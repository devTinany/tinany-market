const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { adicionarMovimento, verificarCaixaAberto } = require("./caixaService")

async function processarPagamento(vendaId, pagamentos, caixaId) {
    return transacao(async (con) => {
        // buscar a venda
        let [vendas] = await con.query(
            "SELECT total, status FROM vendas WHERE id = ? FOR UPDATE", [vendaId]
        )
        if (vendas.length === 0) {
            throw new Error("Venda não encontrada")
        }
        
        let venda = vendas[0]
        if (venda.status === 'paga') {
            throw new Error("Esta venda já foi paga")
        }
        if (venda.status === 'cancelada') {
            throw new Error("Esta venda foi cancelada")
        }

        if (pagamentos.some(pag => !(Number(pag.valor_pago) > 0))) {
            throw new Error("Valor de pagamento inválido")
        }

        // calcular total pago
        let totalPago = Number(pagamentos.reduce((acc, pag) => acc + Number(pag.valor_pago), 0).toFixed(2))
        
        if (totalPago < venda.total) {
            throw new Error(`Pagamento insuficiente. Falta: ${(venda.total - totalPago).toFixed(2)} Kz`)
        }

        // o troco sai sempre do dinheiro
        let trocoTotal = Number((totalPago - venda.total).toFixed(2))
        let dinheiro = pagamentos.filter(p => p.metodo === 'dinheiro').reduce((acc, p) => acc + Number(p.valor_pago), 0)
        if (trocoTotal > dinheiro) {
            throw new Error("O valor pago é superior ao total da venda")
        }
        let trocoPorDar = trocoTotal

        // registar cada forma de pagamento
        for (let pag of pagamentos) {
            let troco = 0
            if (pag.metodo === 'dinheiro') {
                troco = Math.min(trocoPorDar, Number(pag.valor_pago))
                trocoPorDar -= troco
            }

            await con.query(
                `insert into pagamentos (venda_id, metodo, valor_pago, troco) 
                 VALUES (?, ?, ?, ?)`,
                [vendaId, pag.metodo, pag.valor_pago, troco]
            )

            // dinheiro entra logo no caixa
            if (pag.metodo === 'dinheiro' && caixaId) {
                await adicionarMovimento(
                    caixaId, 
                    'entrada', 
                    pag.valor_pago - troco, 
                    `Pagamento da Venda #${vendaId}`,
                    con
                )
            }
        }

        // marcar venda como paga
        await con.query(
            "update vendas SET status = 'paga' where id = ?", [vendaId]
        )

        return {
            sucesso: true,
            venda_id: vendaId,
            total_venda: venda.total,
            total_pago: totalPago,
            troco_total: trocoTotal,
            metodos: pagamentos.map(p => `${p.metodo}: ${p.valor_pago} Kz`).join(', ')
        }

    })
}

// ver resumo de pagamentos de venda
async function obterPagamentosVenda(vendaId) {
    let [pagamentos] = await conexao.query(
        "select * from pagamentos WHERE venda_id = ? order by id asc", [vendaId]
    )
    return pagamentos
}

module.exports = {
    processarPagamento,
    obterPagamentosVenda,
    verificarCaixaAberto
}