const conexao = require("../database/conexao")

async function listarFornecedores() {
    let [fornecedores] = await conexao.promise().query("SELECT * FROM fornecedores ORDER BY nome ASC")
    return fornecedores
}

async function criarFornecedor(nome, contacto, email) {
    let [resultado] = await conexao.promise().query(
        "INSERT INTO fornecedores (nome, contacto, email) VALUES (?, ?, ?)",
        [nome, contacto || null, email || null]
    )
    return { id: resultado.insertId, nome, contacto, email }
}

async function alterarFornecedor(id, nome, contacto, email) {
    // validar ID
    if (!id || isNaN(id)) {
        return null
    }

    // verificar se o fornecedor existe
    let [fornecedores] = await conexao.promise().query(
        "SELECT * FROM fornecedores WHERE id = ?", 
        [id]
    )

    if (fornecedores.length === 0) {
        return null  // fornecedor não encontrado
    }

    // atualizar
    let [resultado] = await conexao.promise().query(
        "UPDATE fornecedores SET nome=?, contacto=?, email=? WHERE id=?",
        [nome, contacto || null, email || null, id]
    )

    if (resultado.affectedRows === 0) {
        return null
    }

    // retornar os dados atualizados
    return {
        id: id,
        nome: nome,
        contacto: contacto,
        email: email
    }
}

async function eliminarFornecedor(id) {
    // verificar se há produtos ligados a este fornecedor antes de apagar
    let [produtos] = await conexao.promise().query("SELECT COUNT(*) as total FROM produtos WHERE fornecedor_id = ?", [id])
    if (produtos[0].total > 0) throw new Error("Não é possível eliminar: existem produtos associados.")
    
    let [resultado] = await conexao.promise().query("DELETE FROM fornecedores WHERE id = ?", [id])
    return resultado.affectedRows > 0
}

module.exports = { listarFornecedores, criarFornecedor, alterarFornecedor, eliminarFornecedor }