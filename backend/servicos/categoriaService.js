const conexao = require("../database/conexao")
const { removerImagem } = require("./imagemService")

async function listarCategorias() {
    let [categorias] = await conexao.query(
        `select c.*, count(p.id) as total_produtos
         from categorias c left join produtos p on p.categoria_id = c.id
         group by c.id order by c.nome asc`
    )
    return categorias
}

// so o id e o nome, para as listas de escolha
async function listarNomes() {
    let [categorias] = await conexao.query("select id, nome from categorias order by nome asc")
    return categorias
}

async function criarCategoria(nome, descricao) {
    let [resultado] = await conexao.query(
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
    let [resultado] = await conexao.query(
        "update categorias set nome = ?, descricao = ? where id = ?",
        [nome, descricao || null, id]
    )
    if (resultado.affectedRows === 0) return null
    return { id, nome, descricao }
}

async function eliminarCategoria(id) {
    await removerImagem("categorias", id)
    let [resultado] = await conexao.query(
        "delete from categorias where id = ?",
        [id]
    )
    return resultado.affectedRows > 0
}

async function contarProdutosPorCategoria(categoriaId) {
    let [resultado] = await conexao.query(
        "SELECT COUNT(*) as total FROM produtos WHERE categoria_id = ?",
        [categoriaId]
    )
    return resultado[0].total
}

module.exports = {
    listarCategorias,
    listarNomes,
    criarCategoria,
    alterarCategoria,
    eliminarCategoria,
    contarProdutosPorCategoria
}