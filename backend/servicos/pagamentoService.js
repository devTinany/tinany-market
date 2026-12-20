const conexao = require("../database/conexao")
const { adicionarMovimento, verificarCaixaAberto } = require("./caixaService")

async function processarPagamento(vendaId, pagamentos, caixaId) {
    try {
        await conexao.promise().query("START TRANSACTION")

        // buscar a venda
        let [vendas] = await conexao.promise().query(
            "SELECT total, status FROM vendas WHERE id = ?", [vendaId]
        )
        if (vendas.length === 0) {
            await conexao.promise().query("ROLLBACK")
            throw new Error("Venda não encontrada")
        }
        
        let venda = vendas[0]
        if (venda.status === 'paga') {
            await conexao.promise().query("ROLLBACK")
            throw new Error("Esta venda já foi paga")
        }

        // calcular total pago
        let totalPago = pagamentos.reduce((acc, pag) => acc + Number(pag.valor_pago), 0)
        
        if (totalPago < venda.total) {
            await conexao.promise().query("ROLLBACK")
            throw new Error(`Pagamento insuficiente. Falta: ${(venda.total - totalPago).toFixed(2)} Kz`)
        }

        // registar cada forma de pagamento
        for (let pag of pagamentos) {
            let troco = 0
            if (pag.metodo === 'dinheiro' && totalPago >= venda.total) {
                troco = totalPago - venda.total
            }

            await conexao.promise().query(
                `insert into pagamentos (venda_id, metodo, valor_pago, troco) 
                 VALUES (?, ?, ?, ?)`,
                [vendaId, pag.metodo, pag.valor_pago, troco]
            )

            // dinheiro entra logo no caixa
            if (pag.metodo === 'dinheiro' && caixaId) {
                await adicionarMovimento(
                    caixaId, 
                    'entrada', 
                    pag.valor_pago, 
                    `Pagamento da Venda #${vendaId}`
                )
            }
        }

        // marcar venda como paga
        await conexao.promise().query(
            "update vendas SET status = 'paga' where id = ?", [vendaId]
        )

        await conexao.promise().query("COMMIT")
        return {
            sucesso: true,
            venda_id: vendaId,
            total_venda: venda.total,
            total_pago: totalPago,
            troco_total: pagamentos.find(p => p.metodo === 'dinheiro')?.troco || 0,
            metodos: pagamentos.map(p => `${p.metodo}: ${p.valor_pago} Kz`).join(', ')
        }

    } catch (erro) {
        await conexao.promise().query("ROLLBACK")
        throw erro
    }
}

// ver resumo de pagamentos de venda
async function obterPagamentosVenda(vendaId) {
    let [pagamentos] = await conexao.promise().query(
        "select * from pagamentos WHERE venda_id = ? order by id asc", [vendaId]
    )
    return pagamentos
}

module.exports = {
    processarPagamento,
    obterPagamentosVenda,
    verificarCaixaAberto
}