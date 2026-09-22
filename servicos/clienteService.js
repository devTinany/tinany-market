const conexao = require("../database/conexao")

// listar todos os clientes
async function listarClientes() {
    let [clientes] = await conexao.promise().query(
        "SELECT * FROM clientes ORDER BY nome ASC"
    )
    return clientes
}

// buscar cliente por ID
async function buscarClientePorId(id) {
    let [clientes] = await conexao.promise().query(
        "SELECT * FROM clientes WHERE id = ?",
        [id]
    )
    return clientes.length > 0 ? clientes[0] : null
}

// criar cliente
async function criarCliente(nome, telefone, email, endereco, nif) {
    let [resultado] = await conexao.promise().query(
        "INSERT INTO clientes (nome, telefone, email, endereco, nif) VALUES (?, ?, ?, ?, ?)",
        [nome, telefone || null, email || null, endereco || null, nif || null]
    )
    return {
        id: resultado.insertId,
        nome, telefone, email, endereco, nif,
        pontos: 0,
        total_compras: 0
    }
}

// atualizar cliente
async function alterarCliente(id, nome, telefone, email, endereco, nif) {
    let [resultado] = await conexao.promise().query(
        "UPDATE clientes SET nome=?, telefone=?, email=?, endereco=?, nif=? WHERE id=?",
        [nome, telefone, email, endereco, nif, id]
    )
    if (resultado.affectedRows === 0) return null
    
    return { id, nome, telefone, email, endereco, nif }
}

// eliminar cliente
async function eliminarCliente(id) {
    let [resultado] = await conexao.promise().query(
        "DELETE FROM clientes WHERE id = ?",
        [id]
    )
    return resultado.affectedRows > 0
}

// histórico de compras do cliente
async function historicoCompras(clienteId) {
    let [compras] = await conexao.promise().query(`
        SELECT v.*, u.nome as vendedor
        FROM vendas v
        LEFT JOIN usuarios u ON v.usuario_id = u.id
        WHERE v.cliente_id = ?
        ORDER BY v.data_venda DESC
    `, [clienteId])
    return compras
}

// atualizar pontos e total de compras
async function atualizarEstatisticas(clienteId, valorCompra) {
    // cada 1000 kz de compra da 1 ponto
    let pontosGanhos = Math.floor(valorCompra / 1000)
    
    await conexao.promise().query(
        `UPDATE clientes 
         SET pontos = pontos + ?, 
             total_compras = total_compras + ?
         WHERE id = ?`,
        [pontosGanhos, valorCompra, clienteId]
    )
}

// pesquisar clientes
async function pesquisarClientes(termo) {
    let [clientes] = await conexao.promise().query(
        `SELECT * FROM clientes 
         WHERE nome LIKE ? OR telefone LIKE ? OR email LIKE ?
         ORDER BY nome ASC`,
        [`%${termo}%`, `%${termo}%`, `%${termo}%`]
    )
    return clientes
}

module.exports = {
    listarClientes,
    buscarClientePorId,
    criarCliente,
    alterarCliente,
    eliminarCliente,
    historicoCompras,
    atualizarEstatisticas,
    pesquisarClientes
}