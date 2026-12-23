const crypto = require("crypto")
const jwt = require("jsonwebtoken")
const conexao = require("../database/conexao")
const { lembrar, esquecerAcessos } = require("./memoria")

// so aceita tokens assinados com este algoritmo, nunca o que vem escrito no token
const algoritmo = "HS256"

async function criarSessao(usuarioId, navegador) {
    // as que passaram de 1 hora ja nao servem
    await conexao.query("delete from sessoes where criada_em < now() - interval 1 hour")
    let id = crypto.randomUUID()
    await conexao.query("insert into sessoes (id, usuario_id, navegador) values (?, ?, ?)", [id, usuarioId, navegador?.slice(0, 255) || null])
    return jwt.sign({ id: usuarioId, sessao: id }, process.env.JWT_SECRET, { expiresIn: "1h", algorithm: algoritmo })
}

// devolve a conta da sessao, ou undefined se ja foi terminada
async function lerSessao(token) {
    let dados
    try {
        dados = jwt.verify(token, process.env.JWT_SECRET, { algorithms: [algoritmo] })
    } catch {
        return undefined
    }
    if (!dados.sessao) return undefined
    let conta = await lembrar(`sessao|${dados.sessao}|${dados.id}`, () => buscarSessao(dados))
    return conta && { ...conta }
}

async function buscarSessao(dados) {
    let [linhas] = await conexao.query(
        `select u.id, u.email, u.tipo, s.id as sessao, s.vista_em < now() - interval 1 minute as antiga
         from sessoes s join usuarios u on u.id = s.usuario_id
         where s.id = ? and u.id = ? and u.bloqueado = 0`,
        [dados.sessao, dados.id]
    )
    if (linhas.length === 0) return undefined
    let { antiga, ...conta } = linhas[0]
    if (antiga) await conexao.query("update sessoes set vista_em = now() where id = ?", [conta.sessao])
    return conta
}

async function listarSessoes(usuarioId) {
    let [sessoes] = await conexao.query(
        `select id, navegador, criada_em, vista_em from sessoes
         where usuario_id = ? and criada_em >= now() - interval 1 hour order by vista_em desc, criada_em desc`,
        [usuarioId]
    )
    return sessoes
}

async function terminarSessao(usuarioId, sessaoId) {
    let [resultado] = await conexao.query("delete from sessoes where id = ? and usuario_id = ?", [sessaoId, usuarioId])
    esquecerAcessos()
    return resultado.affectedRows > 0
}

// con e opcional, para quando faz parte de uma transacao
async function terminarSessoes(usuarioId, menos = "", con = conexao) {
    await con.query("delete from sessoes where usuario_id = ? and id <> ?", [usuarioId, menos])
    esquecerAcessos()
}

module.exports = { criarSessao, lerSessao, listarSessoes, terminarSessao, terminarSessoes }
