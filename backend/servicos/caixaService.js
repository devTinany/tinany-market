const conexao = require("../database/conexao")

async function abrirCaixa(usuarioId, valorInicial, observacoes) {
    let [resultado] = await conexao.promise().query(
        "insert into caixas (usuario_id, valor_inicial, observacoes, status) values (?, ?, ?, 'aberto')",
        [usuarioId, valorInicial || 0, observacoes || null]
    )
    return {
        id: resultado.insertId,
        usuario_id: usuarioId,
        valor_inicial: valorInicial || 0,
        status: 'aberto',
        data_abertura: new Date()
    }
}

async function fecharCaixa(caixaId, valorFinal, observacoes) {
    let [resultado] = await conexao.promise().query(
        "update caixas SET valor_final = ?, data_fechamento = now(), status = 'fechado', observacoes = ? where id = ? AND status = 'aberto'",
        [valorFinal, observacoes || null, caixaId]
    )
    
    if (resultado.affectedRows === 0) return null
    // buscar caixa atualizada
    let [caixas] = await conexao.promise().query("select * from caixas where id = ?", [caixaId])
    return caixas[0]
}

async function adicionarMovimento(caixaId, tipo, valor, descricao) {
    let [resultado] = await conexao.promise().query(
        "insert into movimentos_caixa (caixa_id, tipo, valor, descricao) values (?, ?, ?, ?)",
        [caixaId, tipo, valor, descricao || null]
    )
    return {
        id: resultado.insertId,
        caixa_id: caixaId,
        tipo: tipo,
        valor: valor,
        descricao: descricao
    }
}

async function listarMovimentos(caixaId) {
    let [movimentos] = await conexao.promise().query(
        "select * from movimentos_caixa where caixa_id = ? order by criado_em desc",
        [caixaId]
    )
    return movimentos
}

async function listarCaixas(somenteAbertos = false) {
    let query = "select c.*, u.nome as usuario_nome from caixas c LEFT JOIN usuarios u ON c.usuario_id = u.id" 
    if (somenteAbertos) {
        query += " where c.status = 'aberto'"
    }
    query += " order BY c.data_abertura desc"
    let [caixas] = await conexao.promise().query(query)
    return caixas
}

async function verDetalhesCaixa(caixaId) {
    let [caixas] = await conexao.promise().query(
        "select c.*, u.nome as usuario_nome from caixas c left join usuarios u on c.usuario_id = u.id WHERE c.id = ?",
        [caixaId]
    )
    
    if (caixas.length === 0) return null
    let caixa = caixas[0]
    
    // buscar movimentos
    let [movimentos] = await conexao.promise().query(
        "select * from movimentos_caixa where caixa_id = ? order by criado_em desc",
        [caixaId]
    )
    
    // total da venda
    let totalEntradas = movimentos
        .filter(m => m.tipo === 'entrada')
        .reduce((acc, m) => acc + Number(m.valor), 0)
    
    let totalSaidas = movimentos
        .filter(m => m.tipo === 'saida')
        .reduce((acc, m) => acc + Number(m.valor), 0)
    
    let saldoEsperado = Number(caixa.valor_inicial) + totalEntradas - totalSaidas
    
    return {
        ...caixa,
        movimentos: movimentos,
        resumo: {
            valor_inicial: Number(caixa.valor_inicial),
            total_entradas: totalEntradas,
            total_saidas: totalSaidas,
            saldo_esperado: saldoEsperado,
            valor_final: caixa.valor_final ? Number(caixa.valor_final) : null,
            diferenca: caixa.valor_final ? Number(caixa.valor_final) - saldoEsperado : null
        }
    }
}

async function verificarCaixaAberto(usuarioId) {
    let [caixas] = await conexao.promise().query(
        "select * from caixas where usuario_id = ? and status = 'aberto' order by data_abertura desc limit 1",
        [usuarioId]
    )
    return caixas.length > 0 ? caixas[0] : null
}

module.exports = {
    abrirCaixa,
    fecharCaixa,
    adicionarMovimento,
    listarMovimentos,
    listarCaixas,
    verDetalhesCaixa,
    verificarCaixaAberto
}