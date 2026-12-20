const conexao = require("../database/conexao")

async function listarClientes() {
    let [clientes] = await conexao.promise().query(
        "select * from clientes order by nome asc"
    )
    return clientes
}


async function buscarClientePorId(id) {
    let [clientes] = await conexao.promise().query(
        "select * from clientes WHERE id = ?",
        [id]
    )
    return clientes.length > 0 ? clientes[0] : null
}

async function criarCliente(nome, telefone, email, endereco, nif) {
    let [resultado] = await conexao.promise().query(
        "insert into clientes (nome, telefone, email, endereco, nif) values (?, ?, ?, ?, ?)",
        [nome, telefone || null, email || null, endereco || null, nif || null]
    )
    return {
        id: resultado.insertId,
        nome, telefone, email, endereco, nif,
        pontos: 0,
        total_compras: 0
    }
}

async function alterarCliente(id, nome, telefone, email, endereco, nif) {
    let [resultado] = await conexao.promise().query(
        "update clientes set nome=?, telefone=?, email=?, endereco=?, nif=? where id=?",
        [nome, telefone, email, endereco, nif, id]
    )
    if (resultado.affectedRows === 0) return null
    return { id, nome, telefone, email, endereco, nif }
}


async function eliminarCliente(id) {
    let [resultado] = await conexao.promise().query(
        "delete from clientes WHERE id = ?",
        [id]
    )
    return resultado.affectedRows > 0
}

async function historicoCompras(clienteId) {
    let [compras] = await conexao.promise().query(`
        select v.*, u.nome as vendedor
        FROM vendas v
        LEFT JOIN usuarios u on v.usuario_id = u.id
        where v.cliente_id = ?
        order by v.data_venda DESC
    `, [clienteId])
    return compras
}


async function atualizarEstatisticas(clienteId, valorCompra) {
    let pontosGanhos = Math.floor(valorCompra / 1000)
    await conexao.promise().query(
        `update clientes 
         set pontos = pontos + ?, 
             total_compras = total_compras + ?
         where id = ?`,
        [pontosGanhos, valorCompra, clienteId]
    )
}


async function pesquisarClientes(termo) {
    let [clientes] = await conexao.promise().query(
        `selet * FROM clientes 
         where nome like ? OR telefone LIKE ? or email like ?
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