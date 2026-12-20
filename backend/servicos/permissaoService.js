const conexao = require("../database/conexao")

async function verificarPermissao(usuarioId, modulo, acao) {
    try {
        let [usuario] = await conexao.query(
            "select nivel_acesso_id from usuarios where id = ?",
            [usuarioId]
        )
        
        if (usuario.length === 0) return false
        
        let nivelId = usuario[0].nivel_acesso_id
        
        let [permissoes] = await conexao.query(
            "select permitido from permissoes where nivel_acesso_id = ? and modulo = ? and acao = ?",
            [nivelId, modulo, acao]
        )
        
        return permissoes.length > 0 && permissoes[0].permitido === 1
    } catch (erro) {
        console.error("erro ao verificar permissão:", erro)
        return false
    }
}

async function listarPermissoesNivel(nivelId) {
    let [permissoes] = await conexao.query(
        "select * from permissoes where nivel_acesso_id = ?",
        [nivelId]
    )
    return permissoes
}

// devolve textos como "vendas.criar"
async function minhasPermissoes(usuarioId) {
    let [permissoes] = await conexao.query(
        `select concat(p.modulo, ".", p.acao) as nome from permissoes p
         join usuarios u on u.nivel_acesso_id = p.nivel_acesso_id
         where u.id = ? and p.permitido = 1`,
        [usuarioId]
    )
    return permissoes.map(p => p.nome)
}

async function listarNiveisAcesso() {
    let [niveis] = await conexao.query(
        "select * from niveis_acesso order by id"
    )
    return niveis
}

async function atualizarPermissao(nivelId, modulo, acao, permitido) {
    let [resultado] = await conexao.query(
        "update permissoes set permitido = ? where nivel_acesso_id = ? and modulo = ? and acao = ?",
        [permitido ? 1 : 0, nivelId, modulo, acao]
    )
    return resultado.affectedRows > 0
}

async function registarLog(usuarioId, acao, modulo, detalhes, ipAddress, userAgent) {
    try {
        await conexao.query(
            "insert into logs_atividade (usuario_id, acao, modulo, detalhes, ip_address, user_agent) values (?, ?, ?, ?, ?, ?)",
            [usuarioId, acao, modulo, detalhes || null, ipAddress || null, userAgent || null]
        )
    } catch (erro) {
        console.error("erro ao registar log:", erro)
    }
}

async function listarLogs(filtros = {}) {
    let sql = "select l.*, u.nome as usuario_nome from logs_atividade l left join usuarios u on l.usuario_id = u.id where 1=1"
    let params = []
    
    if (filtros.usuario_id) {
        sql += " and l.usuario_id = ?"
        params.push(filtros.usuario_id)
    }
    
    if (filtros.modulo) {
        sql += " and l.modulo = ?"
        params.push(filtros.modulo)
    }
    
    if (filtros.data_inicio) {
        sql += " and l.criado_em >= ?"
        params.push(filtros.data_inicio)
    }
    
    if (filtros.data_fim) {
        sql += " and l.criado_em <= ?"
        params.push(filtros.data_fim)
    }
    
    sql += " order by l.criado_em desc limit ?"
    params.push(filtros.limite || 100)
    
    let [logs] = await conexao.query(sql, params)
    return logs
}

async function alterarNivelAcesso(usuarioId, nivelId) {
    let [resultado] = await conexao.query(
        `update usuarios set nivel_acesso_id = ?,
         tipo = if(? = (select id from niveis_acesso where nome = 'admin'), 'admin', 'funcionario')
         where id = ?`,
        [nivelId, nivelId, usuarioId]
    )
    return resultado.affectedRows > 0
}

module.exports = {
    verificarPermissao,
    listarPermissoesNivel,
    minhasPermissoes,
    listarNiveisAcesso,
    atualizarPermissao,
    registarLog,
    listarLogs,
    alterarNivelAcesso
}