const conexao = require("../database/conexao")
const carrinhoService = require("./carrinhoService")

async function criarEncomenda(usuarioId, clienteId, observacoes, dataPrevisao) {
    try {
        await conexao.promise().query("start transaction")
        let carrinho = carrinhoService.obterCarrinho(usuarioId)
        if (carrinho.itens.length === 0) {
            await conexao.promise().query("rollback")
            throw new Error("carrinho vazio")
        }
        let numeroEncomenda = "ENC-" + Date.now()

       
        let [resultado] = await conexao.promise().query(
            `insert into encomendas (numero_encomenda, cliente_id, usuario_id, total, observacoes, data_previsao)
            values (?, ?, ?, ?, ?, ?)`,
            [numeroEncomenda, clienteId, usuarioId, carrinho.total, observacoes || null, dataPrevisao || null]
        )
        let encomendaId = resultado.insertId

        for (let item of carrinho.itens) {
            await conexao.promise().query(
                `insert into itens_encomenda (encomenda_id, produto_id, quantidade, preco_unitario, subtotal)
                values (?, ?, ?, ?, ?)`,
                [encomendaId, item.produto_id, item.quantidade, item.preco_unitario, item.subtotal]
            )
        }
        await conexao.promise().query(
            `insert into encomendas_historico (encomenda_id, estado_novo, usuario_id, observacoes)
            values (?, 'pendente', ?, 'encomenda criada')`,
            [encomendaId, usuarioId]
        )

        
        carrinhoService.limparCarrinho(usuarioId)

        await conexao.promise().query("commit")

        return {
            id: encomendaId,
            numero_encomenda: numeroEncomenda,
            total: carrinho.total,
            estado: 'pendente'
        }

    } catch (erro) {
        await conexao.promise().query("rollback")
        throw erro
    }
}

async function listarEncomendas(filtros = {}) {
    let sql = `select e.*, c.nome as cliente_nome, u.nome as usuario_nome
    from encomendas e
    left join clientes c on e.cliente_id = c.id
    left join usuarios u on e.usuario_id = u.id
    where 1=1`
    let params = []

    if (filtros.estado) {
        sql += " and e.estado = ?"
        params.push(filtros.estado)
    }

    if (filtros.cliente_id) {
        sql += " and e.cliente_id = ?"
        params.push(filtros.cliente_id)
    }

    sql += " order by e.criado_em desc"

    if (filtros.limite) {
        sql += " limit ?"
        params.push(filtros.limite)
    }

    let [encomendas] = await conexao.promise().query(sql, params)
    return encomendas
}

async function verDetalhesEncomenda(encomendaId) {
    let [encomendas] = await conexao.promise().query(
        `select e.*, c.nome as cliente_nome, c.telefone as cliente_telefone, u.nome as usuario_nome
        from encomendas e
        left join clientes c on e.cliente_id = c.id
        left join usuarios u on e.usuario_id = u.id
        where e.id = ?`,
        [encomendaId]
    )

    if (encomendas.length === 0) return null

    let encomenda = encomendas[0]

    // buscar itens
    let [itens] = await conexao.promise().query(
        `select ie.*, p.nome as produto_nome
        from itens_encomenda ie
        join produtos p on ie.produto_id = p.id
        where ie.encomenda_id = ?`,
        [encomendaId]
    )

    // buscar histórico
    let [historico] = await conexao.promise().query(
        `select eh.*, u.nome as usuario_nome
        from encomendas_historico eh
        left join usuarios u on eh.usuario_id = u.id
        where eh.encomenda_id = ?
        order by eh.criado_em desc`,
        [encomendaId]
    )

    return {
        ...encomenda,
        itens: itens,
        historico: historico
    }
}

async function atualizarEstado(encomendaId, novoEstado, usuarioId, observacoes) {
    try {
        await conexao.promise().query("start transaction")

        // buscar estado atual
        let [encomendas] = await conexao.promise().query(
            "select estado from encomendas where id = ?",
            [encomendaId]
        )

        if (encomendas.length === 0) {
            await conexao.promise().query("rollback")
            throw new Error("encomenda não encontrada")
        }

        let estadoAnterior = encomendas[0].estado

        // atualizar estado
        let [resultado] = await conexao.promise().query(
            "update encomendas set estado = ? where id = ?",
            [novoEstado, encomendaId]
        )

        if (resultado.affectedRows === 0) {
            await conexao.promise().query("rollback")
            throw new Error("erro ao atualizar estado")
        }

        // registar no histórico
        await conexao.promise().query(
            `insert into encomendas_historico (encomenda_id, estado_anterior, estado_novo, usuario_id, observacoes)
            values (?, ?, ?, ?, ?)`,
            [encomendaId, estadoAnterior, novoEstado, usuarioId, observacoes || null]
        )

        await conexao.promise().query("commit")

        return { sucesso: true, estado_anterior: estadoAnterior, estado_novo: novoEstado }

    } catch (erro) {
        await conexao.promise().query("rollback")
        throw erro
    }
}

async function cancelarEncomenda(encomendaId, usuarioId, motivo) {
    return await atualizarEstado(encomendaId, 'cancelada', usuarioId, motivo)
}

async function encomendasDoCliente(clienteId) {
    let [encomendas] = await conexao.promise().query(
        `select * from encomendas where cliente_id = ? order by criado_em desc`,
        [clienteId]
    )
    return encomendas
}

async function estatisticasEncomendas() {
    let [stats] = await conexao.promise().query(`
        select 
            estado,
            count(*) as total,
            sum(total) as valor_total
        from encomendas
        group by estado
    `)
    return stats
}

module.exports = {
    criarEncomenda,
    listarEncomendas,
    verDetalhesEncomenda,
    atualizarEstado,
    cancelarEncomenda,
    encomendasDoCliente,
    estatisticasEncomendas
}