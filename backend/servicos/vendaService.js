const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const carrinhoService = require("./carrinhoService")

async function finalizarVenda(usuarioId, clienteId, formaPagamento, itensCarrinho, total) {
    let resultado = await transacao(async (con) => {
        // gerar número único para a venda
        const numeroVenda = "VND-" + Date.now()

        // criar o registo da venda
        const [vendaResult] = await con.query(
            `INSERT INTO vendas (numero_venda, usuario_id, cliente_id, total, forma_pagamento) 
             VALUES (?, ?, ?, ?, ?)`,
            [numeroVenda, usuarioId, clienteId || null, total, formaPagamento || 'dinheiro']
        )
        const vendaId = vendaResult.insertId

        // processar cada item do carrinho
        for (const item of itensCarrinho) {
            // verificar estoque atual
            const [produtos] = await con.query(
                "SELECT estoque, nome FROM produtos WHERE id = ? FOR UPDATE", 
                [item.produto_id]
            )

            if (produtos.length === 0 || produtos[0].estoque < item.quantidade) {
                throw new Error(`Estoque insuficiente para: ${produtos[0]?.nome || 'Produto ' + item.produto_id}`)
            }

            const estoqueAnterior = produtos[0].estoque
            const estoqueNovo = estoqueAnterior - item.quantidade

            // baixar o estoque do produto
            await con.query(
                "UPDATE produtos SET estoque = ? WHERE id = ?", 
                [estoqueNovo, item.produto_id]
            )

            // registar no histórico de movimentações
            await con.query(
                `INSERT INTO movimentacoes_estoque 
                 (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id)
                 VALUES (?, 'venda', ?, ?, ?, ?, ?)`,
                [item.produto_id, item.quantidade, estoqueAnterior, estoqueNovo, `Venda ${numeroVenda}`, usuarioId]
            )

            // registar o item na tabela de itens da venda
            await con.query(
                `INSERT INTO itens_venda (venda_id, produto_id, quantidade, preco_unitario, subtotal)
                 VALUES (?, ?, ?, ?, ?)`,
                [vendaId, item.produto_id, item.quantidade, item.preco_unitario, item.subtotal]
            )
        }

        // pontos e total do cliente
        if (clienteId) {
            const pontosGanhos = Math.floor(total / 1000) // 1 ponto a cada 1000 Kz
            await con.query(
                `UPDATE clientes 
                 SET pontos = pontos + ?, total_compras = total_compras + ? 
                 WHERE id = ?`,
                [pontosGanhos, total, clienteId]
            )
        }

        return { 
            sucesso: true, 
            numero_venda: numeroVenda, 
            venda_id: vendaId, 
            total: total 
        }

    })

    // limpar o carrinho do utilizador
    carrinhoService.limparCarrinho(usuarioId)
    return resultado
}

async function listarVendasRecentes(limite = 10) {
    const [vendas] = await conexao.query(`
        SELECT v.*, u.nome as vendedor, c.nome as cliente
        FROM vendas v
        LEFT JOIN usuarios u ON v.usuario_id = u.id
        LEFT JOIN clientes c ON v.cliente_id = c.id
        ORDER BY v.data_venda DESC
        LIMIT ?
    `, [limite])
    return vendas
}

async function verDetalhesVenda(vendaId) {
    const [venda] = await conexao.query(`
        SELECT v.*, u.nome as vendedor, c.nome as cliente
        FROM vendas v
        LEFT JOIN usuarios u ON v.usuario_id = u.id
        LEFT JOIN clientes c ON v.cliente_id = c.id
        WHERE v.id = ?
    `, [vendaId])

    if (venda.length === 0) return null

    const [itens] = await conexao.query(`
        SELECT iv.*, p.nome as produto_nome
        FROM itens_venda iv
        JOIN produtos p ON iv.produto_id = p.id
        WHERE iv.venda_id = ?
    `, [vendaId])

    return {
        ...venda[0],
        itens: itens
    }
}

module.exports = {
    finalizarVenda,
    listarVendasRecentes,
    verDetalhesVenda
}