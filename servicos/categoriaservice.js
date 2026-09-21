const conexao = require("../database/conexao")

// listar todas as categorias
async function listarCategorias() {
    let [categorias] = await conexao.promise().query(
        "SELECT * FROM categorias ORDER BY nome ASC"
    )
    return categorias
}

// criar categoria
async function criarCategoria(nome, descricao) {
    let [resultado] = await conexao.promise().query(
        "INSERT INTO categorias (nome, descricao) VALUES (?, ?)",
        [nome, descricao || null]
    )
    return {
        id: resultado.insertId,
        nome: nome,
        descricao: descricao
    }
}

// atualizar categoria
async function alterarCategoria(id, nome, descricao) {
    let [resultado] = await conexao.promise().query(
        "UPDATE categorias SET nome = ?, descricao = ? WHERE id = ?",
        [nome, descricao, id]
    )
    if (resultado.affectedRows === 0) return null
    
    return { id, nome, descricao }
}

// eliminar categoria
async function eliminarCategoria(id) {
    let [resultado] = await conexao.promise().query(
        "DELETE FROM categorias WHERE id = ?",
        [id]
    )
    return resultado.affectedRows > 0
}

// contar quantos produtos usam esta categoria
async function contarProdutosPorCategoria(categoriaId) {
    let [resultado] = await conexao.promise().query(
        "SELECT COUNT(*) as total FROM produtos WHERE categoria_id = ?",
        [categoriaId]
    )
    return resultado[0].total
}

module.exports = {
    listarCategorias,
    criarCategoria,
    alterarCategoria,
    eliminarCategoria,
    contarProdutosPorCategoria
}