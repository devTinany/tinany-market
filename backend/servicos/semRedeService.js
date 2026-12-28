const transacao = require("../database/transacao")
const { garantirMigracao } = require("./migracaoService")
const auditoria = require("./auditoriaService")
const validades = require("./validadeService")
const { gravarVenda, cancelarNaTransacao } = require("./vendaService")
const { pagarNaTransacao } = require("./pagamentoService")
const { erroPedido } = require("./erros")

const DIAS = 24 * 60 * 60 * 1000
const garantirTabelas = () => Promise.all([
    garantirMigracao("012_idempotencia.sql"), garantirMigracao("016_vendas_sem_rede.sql"), auditoria.garantirTabela(), validades.garantirTabela()
])

// o preco tem de ser o de agora ou um que o produto teve ha pouco tempo
// assim uma mudanca de preco nao estraga a venda, mas ninguem inventa um preco
async function confirmarPreco(con, produto, preco, feitaEm) {
    if (Number(produto.preco) === preco) return
    let [[antigo]] = await con.query(
        `select id from auditoria where tabela = 'produtos' and registo_id = ? and criado_em >= ?
         and cast(json_unquote(json_extract(antes, '$.preco')) as decimal(10,2)) = ? limit 1`,
        [produto.id, new Date(feitaEm.getTime() - 7 * DIAS), preco]
    )
    if (!antigo) throw erroPedido(`o preço de ${produto.nome} não confere`, 409)
}

// a internet pode ter falhado mesmo depois de a venda ter ficado gravada, por pagar
// essa cancela-se, porque a que conta e a que o cliente pagou
async function cancelarIncerta(con, chave, usuarioId) {
    if (!chave) return
    let [[pedido]] = await con.query("select resposta from idempotencia where usuario_id = ? and chave = ? and estado = 'feito'", [usuarioId, chave])
    let resposta = typeof pedido?.resposta === "string" ? JSON.parse(pedido.resposta) : pedido?.resposta
    let vendaId = resposta?.venda?.venda_id
    if (!vendaId) return
    let [[venda]] = await con.query("select status from vendas where id = ? and usuario_id = ?", [vendaId, usuarioId])
    if (venda?.status === "pendente") await cancelarNaTransacao(con, vendaId, usuarioId)
}

// venda feita e paga no aparelho enquanto nao havia internet
async function registarSemRede(usuarioId, { chave, chave_finalizar, feita_em, cliente_id, itens, pagamentos }) {
    let feitaEm = new Date(Math.min(Date.parse(feita_em), Date.now()))
    if (Date.now() - feitaEm > 30 * DIAS) throw erroPedido("esta venda tem mais de 30 dias")
    await garantirTabelas()

    return transacao(async (con) => {
        try {
            await con.query("insert into vendas_sem_rede (usuario_id, chave) values (?, ?)", [usuarioId, chave])
        } catch (erro) {
            if (erro.code !== "ER_DUP_ENTRY") throw erro
            let [[venda]] = await con.query(
                "select v.id as venda_id, v.numero_venda, v.total from vendas_sem_rede s join vendas v on v.id = s.venda_id where s.usuario_id = ? and s.chave = ?",
                [usuarioId, chave]
            )
            return { ...venda, total: Number(venda.total), faltas: [], repetida: true }
        }
        await cancelarIncerta(con, chave_finalizar, usuarioId)

        let [produtos] = await con.query("select id, nome, preco from produtos where id in (?)", [itens.map(i => i.produto_id)])
        let linhas = []
        for (let item of itens) {
            let produto = produtos.find(p => p.id === item.produto_id)
            if (!produto) throw erroPedido("um dos produtos desta venda já não existe")
            await confirmarPreco(con, produto, item.preco_unitario, feitaEm)
            linhas.push({ ...item, nome: produto.nome, subtotal: Math.round(item.quantidade * item.preco_unitario * 100) / 100 })
        }
        let total = Math.round(linhas.reduce((acc, l) => acc + l.subtotal * 100, 0)) / 100

        // o cliente pode ter sido apagado entretanto
        let [[cliente]] = cliente_id ? await con.query("select id from clientes where id = ?", [cliente_id]) : [[]]
        let venda = await gravarVenda(con, usuarioId, cliente?.id ?? null, { itens: linhas, total, desconto: 0 }, { jaSaiu: true })
        await pagarNaTransacao(con, venda.venda_id, pagamentos, usuarioId)
        await con.query("update vendas set data_venda = ? where id = ?", [feitaEm, venda.venda_id])
        await con.query("update pagamentos set data_pagamento = ? where venda_id = ?", [feitaEm, venda.venda_id])
        await con.query("update vendas_sem_rede set venda_id = ? where usuario_id = ? and chave = ?", [venda.venda_id, usuarioId, chave])
        return venda
    })
}

module.exports = { registarSemRede }
