const conexao = require("../database/conexao")

async function listarFornecedores() {
    let [fornecedores] = await conexao.query(`
        SELECT f.*, COUNT(p.id) AS total_produtos
        FROM fornecedores f LEFT JOIN produtos p ON p.fornecedor_id = f.id
        GROUP BY f.id ORDER BY f.nome ASC
    `)
    return fornecedores
}

// so o id e o nome, para as listas de escolha
async function listarNomes() {
    let [fornecedores] = await conexao.query("select id, nome from fornecedores order by nome asc")
    return fornecedores
}

async function criarFornecedor(nome, contacto, email) {
    let [resultado] = await conexao.query(
        "INSERT INTO fornecedores (nome, contacto, email) VALUES (?, ?, ?)",
        [nome, contacto || null, email || null]
    )
    return { id: resultado.insertId, nome, contacto, email }
}

async function alterarFornecedor(id, nome, contacto, email) {
    if (!id || isNaN(id)) {
        return null
    }

    // verificar se o fornecedor existe
    let [fornecedores] = await conexao.query(
        "select * from fornecedores WHERE id = ?", 
        [id]
    )

    if (fornecedores.length === 0) {
        return null 
    }

    // atualizar
    let [resultado] = await conexao.query(
        "UPDATE fornecedores SET nome=?, contacto=?, email=? WHERE id=?",
        [nome, contacto || null, email || null, id]
    )

    if (resultado.affectedRows === 0) {
        return null
    }
    return {
        id: id,
        nome: nome,
        contacto: contacto,
        email: email
    }
}

async function eliminarFornecedor(id) {
    let [produtos] = await conexao.query("SELECT COUNT(*) as total FROM produtos WHERE fornecedor_id = ?", [id])
    if (produtos[0].total > 0) throw new Error("Não é possível eliminar: existem produtos associados.")
    
    let [resultado] = await conexao.query("DELETE FROM fornecedores WHERE id = ?", [id])
    return resultado.affectedRows > 0
}

module.exports = { listarFornecedores, listarNomes, criarFornecedor, alterarFornecedor, eliminarFornecedor }