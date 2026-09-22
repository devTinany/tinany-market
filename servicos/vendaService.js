const conexao = require("../database/conexao")
const carrinhoService = require("./carrinhoService")

async function finalizarVenda(usuarioId, clienteId, formaPagamento, itensCarrinho, total) {
    try {
        // iniciar transação segura
        await conexao.promise().query("START TRANSACTION")

        // gerar número único para a venda
        const numeroVenda = "VND-" + Date.now()

        // criar o registo da venda
        const [vendaResult] = await conexao.promise().query(
            `INSERT INTO vendas (numero_venda, usuario_id, cliente_id, total, forma_pagamento) 
             VALUES (?, ?, ?, ?, ?)`,
            [numeroVenda, usuarioId, clienteId || null, total, formaPagamento || 'dinheiro']
        )
        const vendaId = vendaResult.insertId

        // processar cada item do carrinho
        for (const item of itensCarrinho) {
            // verificar estoque atual
            const [produtos] = await conexao.promise().query(
                "SELECT estoque, nome FROM produtos WHERE id = ?", 
                [item.produto_id]
            )

            if (produtos.length === 0 || produtos[0].estoque < item.quantidade) {
                await conexao.promise().query("ROLLBACK")
                throw new Error(`Estoque insuficiente para: ${produtos[0]?.nome || 'Produto ' + item.produto_id}`)
            }

            const estoqueAnterior = produtos[0].estoque
            const estoqueNovo = estoqueAnterior - item.quantidade

            // baixar o estoque do produto
            await conexao.promise().query(
                "UPDATE produtos SET estoque = ? WHERE id = ?", 
                [estoqueNovo, item.produto_id]
            )

            // registar no histórico de movimentações
            await conexao.promise().query(
                `INSERT INTO movimentacoes_estoque 
                 (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id)
                 VALUES (?, 'venda', ?, ?, ?, ?, ?)`,
                [item.produto_id, item.quantidade, estoqueAnterior, estoqueNovo, `Venda ${numeroVenda}`, usuarioId]
            )

            // registar o item na tabela de itens da venda
            await conexao.promise().query(
                `INSERT INTO itens_venda (venda_id, produto_id, quantidade, preco_unitario, subtotal)
                 VALUES (?, ?, ?, ?, ?)`,
                [vendaId, item.produto_id, item.quantidade, item.preco_unitario, item.subtotal]
            )
        }

        // atualizar estatísticas do cliente
        if (clienteId) {
            const pontosGanhos = Math.floor(total / 1000) // 1 ponto a cada 1000 Kz
            await conexao.promise().query(
                `UPDATE clientes 
                 SET pontos = pontos + ?, total_compras = total_compras + ? 
                 WHERE id = ?`,
                [pontosGanhos, total, clienteId]
            )
        }

        // confirmar todas as alterações
        await conexao.promise().query("COMMIT")

        // limpar o carrinho do utilizador
        carrinhoService.limparCarrinho(usuarioId)

        return { 
            sucesso: true, 
            numero_venda: numeroVenda, 
            venda_id: vendaId, 
            total: total 
        }

    } catch (erro) {
        // se algo falhar, desfaz tudo
        await conexao.promise().query("ROLLBACK")
        throw erro
    }
}

// listar vendas recentes
async function listarVendasRecentes(limite = 10) {
    const [vendas] = await conexao.promise().query(`
        SELECT v.*, u.nome as vendedor, c.nome as cliente
        FROM vendas v
        LEFT JOIN usuarios u ON v.usuario_id = u.id
        LEFT JOIN clientes c ON v.cliente_id = c.id
        ORDER BY v.data_venda DESC
        LIMIT ?
    `, [limite])
    return vendas
}

// ver detalhes de uma venda específica
async function verDetalhesVenda(vendaId) {
    const [venda] = await conexao.promise().query(`
        SELECT v.*, u.nome as vendedor, c.nome as cliente
        FROM vendas v
        LEFT JOIN usuarios u ON v.usuario_id = u.id
        LEFT JOIN clientes c ON v.cliente_id = c.id
        WHERE v.id = ?
    `, [vendaId])

    if (venda.length === 0) return null

    const [itens] = await conexao.promise().query(`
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