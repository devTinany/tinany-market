const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const carrinhoService = require("./carrinhoService")
const { bloquearCaixa, gravarMovimento } = require("./caixaService")
const { obterPagamentosVenda } = require("./pagamentoService")
const { repartirDesconto, resumoIva } = require("./ivaService")
const { partilhar } = require("./memoria")
const { lerLoja } = require("./lojaService")
const { novoNumero } = require("./numeracao")
const { erroPedido } = require("./erros")

// 1 ponto a cada 1000 Kz
const pontosDaVenda = (total) => Math.floor(Number(total) / 1000)

function finalizarVenda(usuarioId, clienteId, totalVisto) {
    return carrinhoService.fecharCarrinho(usuarioId, totalVisto, (carrinho) =>
        transacao(con => gravarVenda(con, usuarioId, clienteId, carrinho))
    )
}

// tambem serve para as encomendas entregues
async function gravarVenda(con, usuarioId, clienteId, { itens: linhas, total, desconto }) {
    // sempre pela mesma ordem, para duas vendas nao se bloquearem uma a outra
    let itens = [...linhas].sort((a, b) => a.produto_id - b.produto_id)
    let aPagar = repartirDesconto(itens, desconto)
    let loja = await lerLoja(con)

    if (clienteId) {
        let [clientes] = await con.query("select id from clientes where id = ? for update", [clienteId])
        if (clientes.length === 0) throw erroPedido("cliente não encontrado")
    }

    let numeroVenda = novoNumero("VND")
    let [venda] = await con.query(
        "insert into vendas (numero_venda, usuario_id, cliente_id, total, desconto) values (?, ?, ?, ?, ?)",
        [numeroVenda, usuarioId, clienteId, total, desconto]
    )

    let vendidos = []
    for (let [i, item] of itens.entries()) {
        let [produtos] = await con.query("select estoque, preco_custo, iva from produtos where id = ? for update", [item.produto_id])
        if (produtos.length === 0 || produtos[0].estoque < item.quantidade) {
            throw erroPedido(`stock insuficiente para ${item.nome}, disponível: ${produtos[0]?.estoque ?? 0}`)
        }
        await mudarStock(con, item.produto_id, produtos[0].estoque, -item.quantidade, "venda", `Venda ${numeroVenda}`, usuarioId)
        let iva = loja.iva_ligado ? produtos[0].iva ?? loja.iva : null
        await con.query(
            `insert into itens_venda (venda_id, produto_id, quantidade, preco_unitario, preco_custo, iva, subtotal, a_pagar)
             values (?, ?, ?, ?, ?, ?, ?, ?)`,
            [venda.insertId, item.produto_id, item.quantidade, item.preco_unitario, produtos[0].preco_custo, iva, item.subtotal, aPagar[i]]
        )
        vendidos.push({ iva, a_pagar: aPagar[i], custo: produtos[0].preco_custo, quantidade: item.quantidade })
    }

    // ficam na venda para os relatorios; sem o custo de um produto nao ha custo da venda
    let custo = vendidos.some(v => v.custo === null) ? null : vendidos.reduce((acc, v) => acc + Number(v.custo) * v.quantidade, 0)
    let totalIva = resumoIva(vendidos).reduce((acc, i) => acc + i.iva, 0)
    await con.query("update vendas set custo = ?, total_iva = ? where id = ?", [custo, totalIva, venda.insertId])

    if (clienteId) {
        await con.query(
            "update clientes set pontos = pontos + ?, total_compras = total_compras + ? where id = ?",
            [pontosDaVenda(total), total, clienteId]
        )
    }

    return { venda_id: venda.insertId, numero_venda: numeroVenda, total }
}

async function mudarStock(con, produtoId, anterior, diferenca, tipo, motivo, usuarioId) {
    await con.query("update produtos set estoque = ? where id = ?", [anterior + diferenca, produtoId])
    await con.query(
        `insert into movimentacoes_estoque
         (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id) values (?, ?, ?, ?, ?, ?, ?)`,
        [produtoId, tipo, Math.abs(diferenca), anterior, anterior + diferenca, motivo, usuarioId]
    )
}

async function cancelarVenda(vendaId, usuarioId) {
    return transacao(async (con) => {
        let [vendas] = await con.query("select * from vendas where id = ? for update", [vendaId])
        if (vendas.length === 0) throw erroPedido("venda não encontrada", 404)
        let venda = vendas[0]
        if (venda.status === "cancelada") throw erroPedido("esta venda já foi cancelada")

        // o dinheiro devolvido sai do caixa de quem cancela
        let [[{ dinheiro }]] = await con.query(
            "select coalesce(sum(valor_pago - troco), 0) as dinheiro from pagamentos where venda_id = ? and metodo = 'dinheiro'",
            [vendaId]
        )
        if (Number(dinheiro) > 0) {
            let caixa = await bloquearCaixa(con, "usuario_id", usuarioId)
            if (!caixa) throw erroPedido("abre o caixa para devolver o dinheiro desta venda")
            await gravarMovimento(con, caixa, "saida", Number(dinheiro), `Devolução da venda ${venda.numero_venda}`)
        }

        if (venda.cliente_id) {
            await con.query(
                "update clientes set pontos = greatest(0, pontos - ?), total_compras = greatest(0, total_compras - ?) where id = ?",
                [pontosDaVenda(venda.total), venda.total, venda.cliente_id]
            )
        }

        let [itens] = await con.query(
            "select produto_id, sum(quantidade) as quantidade from itens_venda where venda_id = ? group by produto_id order by produto_id",
            [vendaId]
        )
        for (let item of itens) {
            let [produtos] = await con.query("select estoque from produtos where id = ? for update", [item.produto_id])
            await mudarStock(con, item.produto_id, produtos[0].estoque, Number(item.quantidade), "entrada", `Cancelamento da venda ${venda.numero_venda}`, usuarioId)
        }

        await con.query("update vendas set status = 'cancelada' where id = ?", [vendaId])
        return { venda_id: vendaId, numero_venda: venda.numero_venda, dinheiro_devolvido: Number(dinheiro) }
    })
}

// sem o custo, que so o admin ve
const colunas = "v.id, v.numero_venda, v.usuario_id, v.cliente_id, v.total, v.desconto, v.status, v.forma_pagamento, v.data_venda"

const juncoes = `
    from vendas v
    left join usuarios u on v.usuario_id = u.id
    left join clientes c on v.cliente_id = c.id`

async function listarVendas({ status, pesquisa, inicio, fim, clienteId }, pagina, limite) {
    let sql = " where 1 = 1"
    let params = []

    if (status) {
        sql += " and v.status = ?"
        params.push(status)
    }
    if (pesquisa) {
        sql += " and (v.numero_venda like ? or c.nome like ?)"
        params.push(`%${pesquisa}%`, `%${pesquisa}%`)
    }
    if (clienteId) {
        sql += " and v.cliente_id = ?"
        params.push(clienteId)
    }
    if (inicio) {
        sql += " and v.data_venda >= ?"
        params.push(inicio)
    }
    if (fim) {
        sql += " and v.data_venda < date_add(?, interval 1 day)"
        params.push(fim)
    }

    let [vendas] = await conexao.query(
        `select ${colunas}, u.nome as vendedor, c.nome as cliente ${juncoes} ${sql}
         order by v.data_venda desc, v.id desc limit ? offset ?`,
        [...params, limite, (pagina - 1) * limite]
    )
    // os nomes so fazem falta na contagem quando se procura por eles
    let [[{ total }]] = await partilhar(`faturas|${sql}|${JSON.stringify(params)}`, () =>
        conexao.query(`select count(*) as total ${pesquisa ? juncoes : "from vendas v"} ${sql}`, params)
    )
    return { vendas, total, pagina, totalPaginas: Math.ceil(total / limite) }
}

async function verDetalhesVenda(vendaId) {
    let [vendas] = await conexao.query(
        `select ${colunas}, u.nome as vendedor, c.nome as cliente, c.telefone as cliente_telefone, c.nif as cliente_nif
         ${juncoes} where v.id = ?`,
        [vendaId]
    )
    if (vendas.length === 0) return null

    let [itens] = await conexao.query(
        `select iv.id, iv.venda_id, iv.produto_id, iv.quantidade, iv.preco_unitario, iv.subtotal, iv.iva, iv.a_pagar,
                p.nome as produto_nome, p.imagem
         from itens_venda iv join produtos p on iv.produto_id = p.id
         where iv.venda_id = ? order by iv.id`,
        [vendaId]
    )
    let subtotal = Math.round(itens.reduce((acc, item) => acc + Number(item.subtotal) * 100, 0)) / 100

    return {
        ...vendas[0], itens, subtotal,
        desconto: Number(vendas[0].desconto),
        iva: resumoIva(itens),
        pagamentos: await obterPagamentosVenda(vendaId)
    }
}

module.exports = { finalizarVenda, gravarVenda, cancelarVenda, listarVendas, verDetalhesVenda, colunas }
