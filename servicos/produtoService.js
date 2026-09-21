const conexao = require("../database/conexao")

// carregar os produtos (com categoria e fornecedor)
async function carregarProdutos() {
    let [produtos] = await conexao.promise().query(`
        SELECT p.*, c.nome AS categoria_nome, f.nome AS fornecedor_nome
        FROM produtos p 
        LEFT JOIN categorias c ON p.categoria_id = c.id
        LEFT JOIN fornecedores f ON p.fornecedor_id = f.id
    `)
    return produtos
}

// criar produto
async function criarProduto(nome, preco, estoque, estoque_minimo = 5, categoria_id = null, fornecedor_id = null) {
    let [resultado] = await conexao.promise().query(
        "INSERT INTO produtos (nome, preco, estoque, estoque_minimo, categoria_id, fornecedor_id) VALUES (?, ?, ?, ?, ?, ?)",
        [nome, preco, estoque, estoque_minimo, categoria_id, fornecedor_id]
    )
   
    return {
        id: resultado.insertId,
        nome: nome,
        preco: preco,
        estoque: estoque,
        estoque_minimo: estoque_minimo,
        categoria_id: categoria_id,
        fornecedor_id: fornecedor_id
    }
}

// alterar produto
async function alterarProduto(id, nome, preco, estoque, estoque_minimo, categoria_id, fornecedor_id) {
    let [resultados] = await conexao.promise().query(
        "UPDATE produtos SET nome = ?, preco = ?, estoque = ?, estoque_minimo = ?, categoria_id = ?, fornecedor_id = ? WHERE id = ?",
        [nome, preco, estoque, estoque_minimo, categoria_id, fornecedor_id, id]
    )

    if (resultados.affectedRows === 0) {
        return null
    }

    return {
        id: id,
        nome: nome,
        preco: preco,
        estoque: estoque,
        estoque_minimo: estoque_minimo,
        categoria_id: categoria_id,
        fornecedor_id: fornecedor_id
    }
}

// eliminar produto
async function eliminarProduto(id) {
    let [resultado] = await conexao.promise().query("DELETE FROM produtos WHERE id = ?", [id])
    return resultado.affectedRows > 0
}

// estoque avançado

// entrada de estoque
async function entradaEstoque(id, quantidade, motivo, usuarioId) {
    try {
        await conexao.promise().query("START TRANSACTION")

        let [produtos] = await conexao.promise().query("SELECT estoque FROM produtos WHERE id = ?", [id])
        if (produtos.length === 0) {
            await conexao.promise().query("ROLLBACK")
            return null
        }

        let estoqueAnterior = produtos[0].estoque
        let estoqueNovo = estoqueAnterior + quantidade

        await conexao.promise().query("UPDATE produtos SET estoque = ? WHERE id = ?", [estoqueNovo, id])

        await conexao.promise().query(
            `INSERT INTO movimentacoes_estoque (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id) 
             VALUES (?, 'entrada', ?, ?, ?, ?, ?)`,
            [id, quantidade, estoqueAnterior, estoqueNovo, motivo || 'Entrada manual', usuarioId]
        )

        await conexao.promise().query("COMMIT")

        let [produtoAtualizado] = await conexao.promise().query(
            `SELECT p.*, c.nome AS categoria_nome, f.nome AS fornecedor_nome FROM produtos p 
             LEFT JOIN categorias c ON p.categoria_id = c.id 
             LEFT JOIN fornecedores f ON p.fornecedor_id = f.id WHERE p.id = ?`, [id]
        )
        return produtoAtualizado[0]

    } catch (erro) {
        await conexao.promise().query("ROLLBACK")
        throw erro
    }
}

// saída de estoque
async function saidaEstoque(id, quantidade, motivo, usuarioId) {
    try {
        await conexao.promise().query("START TRANSACTION")

        let [produtos] = await conexao.promise().query("SELECT estoque FROM produtos WHERE id = ?", [id])
        if (produtos.length === 0) {
            await conexao.promise().query("ROLLBACK")
            return null
        }

        let estoqueAnterior = produtos[0].estoque
        if (estoqueAnterior < quantidade) {
            await conexao.promise().query("ROLLBACK")
            return null // estoque insuficiente
        }

        let estoqueNovo = estoqueAnterior - quantidade

        await conexao.promise().query("UPDATE produtos SET estoque = ? WHERE id = ?", [estoqueNovo, id])

        await conexao.promise().query(
            `INSERT INTO movimentacoes_estoque (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id) 
             VALUES (?, 'saida', ?, ?, ?, ?, ?)`,
            [id, quantidade, estoqueAnterior, estoqueNovo, motivo || 'Saída manual', usuarioId]
        )

        await conexao.promise().query("COMMIT")

        let [produtoAtualizado] = await conexao.promise().query(
            `SELECT p.*, c.nome AS categoria_nome, f.nome AS fornecedor_nome FROM produtos p 
             LEFT JOIN categorias c ON p.categoria_id = c.id 
             LEFT JOIN fornecedores f ON p.fornecedor_id = f.id WHERE p.id = ?`, [id]
        )
        return produtoAtualizado[0]

    } catch (erro) {
        await conexao.promise().query("ROLLBACK")
        throw erro
    }
}

// ajuste de estoque
async function ajusteEstoque(id, quantidadeFinal, motivo, usuarioId) {
    try {
        await conexao.promise().query("START TRANSACTION")

        let [produtos] = await conexao.promise().query("SELECT estoque FROM produtos WHERE id = ?", [id])
        if (produtos.length === 0) {
            await conexao.promise().query("ROLLBACK")
            return null
        }

        let estoqueAnterior = produtos[0].estoque
        let diferenca = quantidadeFinal - estoqueAnterior

        await conexao.promise().query("UPDATE produtos SET estoque = ? WHERE id = ?", [quantidadeFinal, id])

        await conexao.promise().query(
            `INSERT INTO movimentacoes_estoque (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id) 
             VALUES (?, 'ajuste', ?, ?, ?, ?, ?)`,
            [id, diferenca, estoqueAnterior, quantidadeFinal, motivo || 'Ajuste de inventário', usuarioId]
        )

        await conexao.promise().query("COMMIT")

        let [produtoAtualizado] = await conexao.promise().query(
            `SELECT p.*, c.nome AS categoria_nome, f.nome AS fornecedor_nome FROM produtos p 
             LEFT JOIN categorias c ON p.categoria_id = c.id 
             LEFT JOIN fornecedores f ON p.fornecedor_id = f.id WHERE p.id = ?`, [id]
        )
        return produtoAtualizado[0]

    } catch (erro) {
        await conexao.promise().query("ROLLBACK")
        throw erro
    }
}

// histórico

async function listarHistorico(produtoId) {
    let [historico] = await conexao.promise().query(
        `SELECT m.*, u.nome AS usuario_nome, p.nome AS produto_nome
         FROM movimentacoes_estoque m
         LEFT JOIN usuarios u ON m.usuario_id = u.id
         JOIN produtos p ON m.produto_id = p.id
         WHERE m.produto_id = ?
         ORDER BY m.criado_em DESC`,
        [produtoId]
    )
    return historico
}

async function listarTodoHistorico() {
    let [historico] = await conexao.promise().query(
        `SELECT m.*, u.nome AS usuario_nome, p.nome AS produto_nome
         FROM movimentacoes_estoque m
         LEFT JOIN usuarios u ON m.usuario_id = u.id
         JOIN produtos p ON m.produto_id = p.id
         ORDER BY m.criado_em DESC
         LIMIT 100`
    )
    return historico
}

async function definirEstoqueMinimo(id, estoqueMinimo) {
    let [resultado] = await conexao.promise().query(
        "UPDATE produtos SET estoque_minimo = ? WHERE id = ?", [estoqueMinimo, id]
    )
    if (resultado.affectedRows === 0) return null

    let [produtos] = await conexao.promise().query("SELECT * FROM produtos WHERE id = ?", [id])
    return produtos[0]
}

async function produtosSemEstoque() {
    let [produtos] = await conexao.promise().query("SELECT * FROM produtos WHERE estoque = 0")
    return produtos
}

async function produtosEstoqueBaixo() {
    let [produtos] = await conexao.promise().query(
        "SELECT * FROM produtos WHERE estoque <= estoque_minimo AND estoque > 0"
    )
    return produtos
}

async function pesquisarProdutos(filtros) {
    let sql = "SELECT id, nome, preco, estoque, estoque_minimo FROM produtos WHERE 1=1"
    let params = []

    if (filtros.nome) {
        sql += " AND nome LIKE ?"
        params.push(`%${filtros.nome}%`)
    }
    if (filtros.preco_min) {
        sql += " AND preco >= ?"
        params.push(Number(filtros.preco_min))
    }
    if (filtros.preco_max) {
        sql += " AND preco <= ?"
        params.push(Number(filtros.preco_max))
    }
    if (filtros.estoque_min) {
        sql += " AND estoque >= ?"
        params.push(Number(filtros.estoque_min))
    }
    if (filtros.estoque_max) {
        sql += " AND estoque <= ?"
        params.push(Number(filtros.estoque_max))
    }

    let ordem = "nome ASC"
    if (filtros.ordenar === "preco_asc") ordem = "preco ASC"
    else if (filtros.ordenar === "preco_desc") ordem = "preco DESC"
    else if (filtros.ordenar === "estoque_asc") ordem = "estoque ASC"
    else if (filtros.ordenar === "estoque_desc") ordem = "estoque DESC"
    else if (filtros.ordenar === "nome_desc") ordem = "nome DESC"

    sql += ` ORDER BY ${ordem}`

    let pagina = Number(filtros.pagina) || 1
    let limite = Number(filtros.limite) || 10
    let offset = (pagina - 1) * limite

    sql += " LIMIT ? OFFSET ?"
    params.push(limite, offset)

    let [produtos] = await conexao.promise().query(sql, params)
    return produtos
}

async function contarProdutos(filtros) {
    let sql = "SELECT COUNT(*) as total FROM produtos WHERE 1=1"
    let params = []

    if (filtros.nome) {
        sql += " AND nome LIKE ?"
        params.push(`%${filtros.nome}%`)
    }
    if (filtros.preco_min) {
        sql += " AND preco >= ?"
        params.push(Number(filtros.preco_min))
    }
    if (filtros.preco_max) {
        sql += " AND preco <= ?"
        params.push(Number(filtros.preco_max))
    }
    if (filtros.estoque_min) {
        sql += " AND estoque >= ?"
        params.push(Number(filtros.estoque_min))
    }
    if (filtros.estoque_max) {
        sql += " AND estoque <= ?"
        params.push(Number(filtros.estoque_max))
    }

    let [resultado] = await conexao.promise().query(sql, params)
    return resultado[0].total
}

// exportar as funções
module.exports = {
    carregarProdutos,
    criarProduto,
    alterarProduto,
    eliminarProduto,
    entradaEstoque,          
    saidaEstoque,            
    ajusteEstoque,           
    definirEstoqueMinimo,
    produtosSemEstoque,
    produtosEstoqueBaixo,
    pesquisarProdutos,
    contarProdutos,
    listarHistorico,         
    listarTodoHistorico      
}