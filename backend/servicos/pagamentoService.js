const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { bloquearCaixa, gravarMovimento } = require("./caixaService")
const { erroPedido } = require("./erros")
const { lerLoja } = require("./lojaService")

const metodos = ["dinheiro", "cartao", "multicaixa", "transferencia"]

// contas feitas em centimos para nao haver erros de arredondamento
const centimos = (valor) => Math.round(Number(valor) * 100)

async function processarPagamento(vendaId, pagamentos, usuarioId) {
    let linhas = pagamentos.map(p => ({ metodo: p?.metodo, pago: centimos(p?.valor_pago) }))
    if (linhas.some(p => !metodos.includes(p.metodo))) throw erroPedido("método de pagamento inválido")
    if (linhas.some(p => !(p.pago > 0 && p.pago < 10000000000))) throw erroPedido("valor de pagamento inválido")

    let { metodos: ligados } = await lerLoja()
    let desligado = linhas.find(p => !ligados.includes(p.metodo))
    if (desligado) throw erroPedido("esse método de pagamento está desligado nas configurações")

    return transacao(async (con) => {
        let [vendas] = await con.query("select numero_venda, total, status from vendas where id = ? for update", [vendaId])
        if (vendas.length === 0) throw erroPedido("venda não encontrada", 404)

        let venda = vendas[0]
        if (venda.status === "paga") throw erroPedido("esta venda já foi paga")
        if (venda.status === "cancelada") throw erroPedido("esta venda foi cancelada")

        let caixa = await bloquearCaixa(con, "usuario_id", usuarioId)
        if (!caixa) throw erroPedido("abre o caixa antes de cobrar")

        let total = centimos(venda.total)
        let pago = linhas.reduce((acc, p) => acc + p.pago, 0)
        let dinheiro = linhas.filter(p => p.metodo === "dinheiro").reduce((acc, p) => acc + p.pago, 0)
        let troco = pago - total

        if (troco < 0) throw erroPedido(`pagamento insuficiente, faltam ${(-troco / 100).toFixed(2)} Kz`)
        // o troco sai sempre do dinheiro
        if (troco > dinheiro) throw erroPedido("o valor pago é superior ao total da venda")

        let trocoPorDar = troco
        for (let linha of linhas) {
            let trocoLinha = linha.metodo === "dinheiro" ? Math.min(trocoPorDar, linha.pago) : 0
            trocoPorDar -= trocoLinha
            await con.query(
                "insert into pagamentos (venda_id, metodo, valor_pago, troco) values (?, ?, ?, ?)",
                [vendaId, linha.metodo, linha.pago / 100, trocoLinha / 100]
            )
        }

        // so o dinheiro entra na gaveta
        if (dinheiro > troco) {
            await gravarMovimento(con, caixa, "entrada", (dinheiro - troco) / 100, `Pagamento da venda ${venda.numero_venda}`)
        }

        let usados = [...new Set(linhas.map(p => p.metodo))]
        await con.query(
            "update vendas set status = 'paga', forma_pagamento = ? where id = ?",
            [usados.length === 1 ? usados[0] : "misto", vendaId]
        )

        return { venda_id: vendaId, total_venda: total / 100, total_pago: pago / 100, troco_total: troco / 100 }
    })
}

async function obterPagamentosVenda(vendaId) {
    let [pagamentos] = await conexao.query("select * from pagamentos where venda_id = ? order by id asc", [vendaId])
    return pagamentos
}

module.exports = { metodos, processarPagamento, obterPagamentosVenda }
