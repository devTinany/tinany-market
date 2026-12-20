const conexao = require("../database/conexao")

async function listarCategorias() {
    let [categorias] = await conexao.promise().query(
        "select * from categorias order by nome asc"
    )
    return categorias
}

async function criarCategoria(nome, descricao) {
    let [resultado] = await conexao.promise().query(
        "insert into categorias (nome, descricao) values (?, ?)",
        [nome, descricao || null]
    )
    return {
        id: resultado.insertId,
        nome: nome,
        descricao: descricao
    }
}

async function alterarCategoria(id, nome, descricao) {
    let [resultado] = await conexao.promise().query(
        "update categorias set nome = ?, descricao = ? where id = ?",
        [nome, descricao, id]
    )
    if (resultado.affectedRows === 0) return null
    return { id, nome, descricao }
}

async function eliminarCategoria(id) {
    let [resultado] = await conexao.promise().query(
        "delete from categorias where id = ?",
        [id]
    )
    return resultado.affectedRows > 0
}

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