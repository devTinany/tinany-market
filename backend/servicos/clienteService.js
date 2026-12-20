const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { colunas } = require("./vendaService")
const { erroPedido } = require("./erros")

async function listarClientes() {
    let [clientes] = await conexao.query("select * from clientes order by nome, id")
    return clientes
}

async function pesquisarClientes(termo, pagina, limite) {
    let filtro = ""
    let params = []
    if (termo) {
        filtro = " where c.nome like ? or c.telefone like ? or c.email like ? or c.nif like ?"
        params = Array(4).fill(`%${termo}%`)

        // o mesmo numero pode estar guardado com espacos ou com o 244
        let digitos = termo.replace(/\D/g, "")
        if (/^[\d\s+()-]+$/.test(termo) && digitos.length >= 6) {
            filtro += " or regexp_replace(c.telefone, '[^0-9]', '') like ?"
            params.push(`%${digitos.slice(-9)}`)
        }
    }
    // primeiro a pagina, depois as compras so desses clientes
    let [ids] = await conexao.query(
        `select c.id from clientes c ${filtro} order by c.nome, c.id limit ? offset ?`,
        [...params, limite, (pagina - 1) * limite]
    )
    let clientes = await buscarComCompras(ids.map(c => c.id))
    let [[{ total }]] = await conexao.query(`select count(*) as total from clientes c ${filtro}`, params)
    return { clientes, total, pagina, totalPaginas: Math.ceil(total / limite) }
}

// as vendas canceladas nao contam
async function buscarComCompras(ids) {
    if (ids.length === 0) return []
    let [clientes] = await conexao.query(
        `select c.*, coalesce(v.compras, 0) as num_compras, coalesce(v.gasto, 0) as total_gasto, v.ultima as ultima_compra
         from clientes c
         left join (
             select cliente_id, count(*) as compras, sum(total) as gasto, max(data_venda) as ultima
             from vendas where cliente_id in (?) and status <> 'cancelada' group by cliente_id
         ) v on v.cliente_id = c.id
         where c.id in (?) order by c.nome, c.id`,
        [ids, ids]
    )
    return clientes
}

async function buscarClientePorId(id) {
    return (await buscarComCompras([id]))[0] || null
}

async function verificarNif(nif, id = 0) {
    if (!nif) return
    let [iguais] = await conexao.query("select nome from clientes where nif = ? and id <> ? limit 1", [nif, id])
    if (iguais.length > 0) throw erroPedido(`já existe um cliente com este NIF: ${iguais[0].nome}`, 409)
}

async function criarCliente({ nome, telefone, email, endereco, nif }) {
    await verificarNif(nif)
    let [resultado] = await conexao.query(
        "insert into clientes (nome, telefone, email, endereco, nif) values (?, ?, ?, ?, ?)",
        [nome, telefone, email, endereco, nif]
    )
    return buscarClientePorId(resultado.insertId)
}

async function alterarCliente(id, { nome, telefone, email, endereco, nif }) {
    let atual = await buscarClientePorId(id)
    if (!atual) return null
    if (nif !== atual.nif) await verificarNif(nif, id)

    await conexao.query(
        "update clientes set nome = ?, telefone = ?, email = ?, endereco = ?, nif = ? where id = ?",
        [nome, telefone, email, endereco, nif, id]
    )
    return buscarClientePorId(id)
}

// com vendas ou encomendas o cliente fica, para nao se perder o historico
async function eliminarCliente(id) {
    return transacao(async (con) => {
        let [clientes] = await con.query("select id from clientes where id = ? for update", [id])
        if (clientes.length === 0) return false

        let [[uso]] = await con.query(
            `select (select count(*) from vendas where cliente_id = ?) as vendas,
                    (select count(*) from encomendas where cliente_id = ?) as encomendas`,
            [id, id]
        )
        if (uso.vendas + uso.encomendas > 0) {
            throw erroPedido("este cliente tem vendas ou encomendas e não pode ser eliminado", 409)
        }
        await con.query("delete from clientes where id = ?", [id])
        return true
    })
}

async function historicoCompras(clienteId) {
    let [compras] = await conexao.query(
        `select ${colunas}, u.nome as vendedor
         from vendas v left join usuarios u on v.usuario_id = u.id
         where v.cliente_id = ? order by v.data_venda desc`,
        [clienteId]
    )
    return compras
}

module.exports = {
    listarClientes,
    buscarClientePorId,
    criarCliente,
    alterarCliente,
    eliminarCliente,
    historicoCompras,
    pesquisarClientes
}
