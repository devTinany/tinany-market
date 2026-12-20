const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { fecharCarrinho } = require("./carrinhoService")
const { gravarVenda } = require("./vendaService")
const { novoNumero } = require("./numeracao")
const { erroPedido } = require("./erros")

// para onde pode ir cada estado; a entrega tem funcao propria
const seguintes = {
    pendente: ["em_preparacao", "cancelada"],
    em_preparacao: ["pronta", "cancelada"],
    pronta: ["cancelada"]
}

async function gravarHistorico(con, encomendaId, anterior, novo, usuarioId, observacoes) {
    await con.query(
        `insert into encomendas_historico (encomenda_id, estado_anterior, estado_novo, usuario_id, observacoes)
         values (?, ?, ?, ?, ?)`,
        [encomendaId, anterior, novo, usuarioId, observacoes || null]
    )
}

function criarEncomenda(usuarioId, { clienteId, observacoes, dataPrevisao, total }) {
    return fecharCarrinho(usuarioId, total, (carrinho) => transacao(async (con) => {
        let [clientes] = await con.query("select id from clientes where id = ? for update", [clienteId])
        if (clientes.length === 0) throw erroPedido("cliente não encontrado")

        let numero = novoNumero("ENC")
        let [inserida] = await con.query(
            `insert into encomendas (numero_encomenda, cliente_id, usuario_id, total, observacoes, data_previsao)
             values (?, ?, ?, ?, ?, ?)`,
            [numero, clienteId, usuarioId, carrinho.total, observacoes, dataPrevisao]
        )
        for (let item of carrinho.itens) {
            await con.query(
                `insert into itens_encomenda (encomenda_id, produto_id, quantidade, preco_unitario, subtotal)
                 values (?, ?, ?, ?, ?)`,
                [inserida.insertId, item.produto_id, item.quantidade, item.preco_unitario, item.subtotal]
            )
        }
        await gravarHistorico(con, inserida.insertId, null, "pendente", usuarioId, "encomenda criada")
        return { id: inserida.insertId, numero_encomenda: numero, total: carrinho.total, estado: "pendente" }
    }))
}

const juncoes = `
    from encomendas e
    left join clientes c on e.cliente_id = c.id
    left join usuarios u on e.usuario_id = u.id`

async function listarEncomendas({ estado, pesquisa, clienteId }, pagina, limite) {
    let sql = " where 1 = 1"
    let params = []
    if (estado) {
        sql += " and e.estado = ?"
        params.push(estado)
    }
    if (pesquisa) {
        sql += " and (e.numero_encomenda like ? or c.nome like ?)"
        params.push(`%${pesquisa}%`, `%${pesquisa}%`)
    }
    if (clienteId) {
        sql += " and e.cliente_id = ?"
        params.push(clienteId)
    }

    // primeiro as que faltam entregar, pela data combinada
    let [encomendas] = await conexao.query(
        `select e.*, c.nome as cliente_nome, u.nome as usuario_nome,
                e.estado not in ('entregue', 'cancelada') and e.data_previsao < now() as atrasada
         ${juncoes} ${sql}
         order by e.estado in ('entregue', 'cancelada'),
                  if(e.estado in ('entregue', 'cancelada'), null, coalesce(e.data_previsao, '9999-12-31')),
                  e.criado_em desc, e.id desc
         limit ? offset ?`,
        [...params, limite, (pagina - 1) * limite]
    )
    let [[{ total }]] = await conexao.query(`select count(*) as total ${juncoes} ${sql}`, params)
    return { encomendas, total, pagina, totalPaginas: Math.ceil(total / limite) }
}

async function buscarItens(con, encomendaId) {
    let [itens] = await con.query(
        `select ie.id, ie.produto_id, ie.quantidade, ie.preco_unitario, ie.subtotal, p.nome as produto_nome, p.imagem
         from itens_encomenda ie join produtos p on ie.produto_id = p.id
         where ie.encomenda_id = ? order by ie.id`,
        [encomendaId]
    )
    let subtotal = Math.round(itens.reduce((acc, item) => acc + Number(item.subtotal) * 100, 0)) / 100
    return { itens, subtotal }
}

const descontoDe = (subtotal, total) => Math.max(0, Math.round((subtotal - Number(total)) * 100) / 100)

async function verDetalhesEncomenda(encomendaId) {
    let [encomendas] = await conexao.query(
        `select e.*, c.nome as cliente_nome, c.telefone as cliente_telefone, u.nome as usuario_nome, v.numero_venda
         ${juncoes} left join vendas v on e.venda_id = v.id where e.id = ?`,
        [encomendaId]
    )
    if (encomendas.length === 0) return null

    let { itens, subtotal } = await buscarItens(conexao, encomendaId)
    let [historico] = await conexao.query(
        `select h.id, h.estado_anterior, h.estado_novo, h.observacoes, h.criado_em, u.nome as usuario_nome
         from encomendas_historico h left join usuarios u on h.usuario_id = u.id
         where h.encomenda_id = ? order by h.id desc`,
        [encomendaId]
    )
    return { ...encomendas[0], itens, subtotal, desconto: descontoDe(subtotal, encomendas[0].total), historico }
}

async function bloquearEncomenda(con, encomendaId) {
    let [encomendas] = await con.query("select * from encomendas where id = ? for update", [encomendaId])
    if (encomendas.length === 0) throw erroPedido("encomenda não encontrada", 404)
    return encomendas[0]
}

async function atualizarEstado(encomendaId, novoEstado, usuarioId, observacoes) {
    return transacao(async (con) => {
        let { estado } = await bloquearEncomenda(con, encomendaId)
        if (!seguintes[estado]?.includes(novoEstado)) {
            throw erroPedido("a encomenda não pode passar para esse estado", 409)
        }
        await con.query("update encomendas set estado = ? where id = ?", [novoEstado, encomendaId])
        await gravarHistorico(con, encomendaId, estado, novoEstado, usuarioId, observacoes)
        return { estado_anterior: estado, estado_novo: novoEstado }
    })
}

// a entrega cria a venda, com os precos combinados, e e ai que o stock baixa
async function entregarEncomenda(encomendaId, usuarioId) {
    return transacao(async (con) => {
        let encomenda = await bloquearEncomenda(con, encomendaId)
        if (encomenda.estado !== "pronta") throw erroPedido("só se entrega uma encomenda pronta", 409)

        let { itens, subtotal } = await buscarItens(con, encomendaId)
        let venda = await gravarVenda(con, usuarioId, encomenda.cliente_id, {
            itens: itens.map(item => ({ ...item, nome: item.produto_nome })),
            total: Number(encomenda.total),
            desconto: descontoDe(subtotal, encomenda.total)
        })
        await con.query("update encomendas set estado = 'entregue', venda_id = ? where id = ?", [venda.venda_id, encomendaId])
        await gravarHistorico(con, encomendaId, "pronta", "entregue", usuarioId, `venda ${venda.numero_venda}`)
        return venda
    })
}

module.exports = { criarEncomenda, listarEncomendas, verDetalhesEncomenda, atualizarEstado, entregarEncomenda }
