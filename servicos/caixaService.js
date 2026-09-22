const conexao = require("../database/conexao")

// abrir novo caixa
async function abrirCaixa(usuarioId, valorInicial, observacoes) {
    let [resultado] = await conexao.promise().query(
        "INSERT INTO caixas (usuario_id, valor_inicial, observacoes, status) VALUES (?, ?, ?, 'aberto')",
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

// fechar caixa
async function fecharCaixa(caixaId, valorFinal, observacoes) {
    let [resultado] = await conexao.promise().query(
        "UPDATE caixas SET valor_final = ?, data_fechamento = NOW(), status = 'fechado', observacoes = ? WHERE id = ? AND status = 'aberto'",
        [valorFinal, observacoes || null, caixaId]
    )
    
    if (resultado.affectedRows === 0) return null
    
    // buscar caixa atualizado
    let [caixas] = await conexao.promise().query("SELECT * FROM caixas WHERE id = ?", [caixaId])
    return caixas[0]
}

// adicionar movimento ao caixa
async function adicionarMovimento(caixaId, tipo, valor, descricao) {
    let [resultado] = await conexao.promise().query(
        "INSERT INTO movimentos_caixa (caixa_id, tipo, valor, descricao) VALUES (?, ?, ?, ?)",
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

// listar movimentos de um caixa
async function listarMovimentos(caixaId) {
    let [movimentos] = await conexao.promise().query(
        "SELECT * FROM movimentos_caixa WHERE caixa_id = ? ORDER BY criado_em DESC",
        [caixaId]
    )
    return movimentos
}

// listar caixas
async function listarCaixas(somenteAbertos = false) {
    let query = "SELECT c.*, u.nome as usuario_nome FROM caixas c LEFT JOIN usuarios u ON c.usuario_id = u.id"
    
    if (somenteAbertos) {
        query += " WHERE c.status = 'aberto'"
    }
    
    query += " ORDER BY c.data_abertura DESC"
    
    let [caixas] = await conexao.promise().query(query)
    return caixas
}

// ver detalhes de um caixa
async function verDetalhesCaixa(caixaId) {
    let [caixas] = await conexao.promise().query(
        "SELECT c.*, u.nome as usuario_nome FROM caixas c LEFT JOIN usuarios u ON c.usuario_id = u.id WHERE c.id = ?",
        [caixaId]
    )
    
    if (caixas.length === 0) return null
    
    let caixa = caixas[0]
    
    // buscar movimentos
    let [movimentos] = await conexao.promise().query(
        "SELECT * FROM movimentos_caixa WHERE caixa_id = ? ORDER BY criado_em DESC",
        [caixaId]
    )
    
    // calcular totais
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

// verificar se há caixa aberto
async function verificarCaixaAberto(usuarioId) {
    let [caixas] = await conexao.promise().query(
        "SELECT * FROM caixas WHERE usuario_id = ? AND status = 'aberto' ORDER BY data_abertura DESC LIMIT 1",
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