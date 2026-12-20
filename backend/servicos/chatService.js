const fs = require("fs/promises")
const path = require("path")
const crypto = require("crypto")
const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { erroPedido } = require("./erros")
const { extensao } = require("./imagemService")

// fora da pasta uploads, que e publica
const pastaAnexos = path.join(__dirname, "..", "anexos")
const online = "exists (select 1 from sessoes s where s.usuario_id = u.id and s.vista_em > now() - interval 2 minute)"

const tipoAnexo = (dados) => extensao(dados) || (dados.subarray(0, 5).toString() === "%PDF-" ? "pdf" : null)

async function lerMembro(conversaId, usuarioId) {
    let [linhas] = await conexao.query(
        `select c.id, c.nome, c.par, c.todos, m.lida_ate, m.limpa_ate
         from conversas_membros m join conversas c on c.id = m.conversa_id
         where m.conversa_id = ? and m.usuario_id = ?`,
        [conversaId, usuarioId]
    )
    if (linhas.length === 0) throw erroPedido("conversa não encontrada", 404)
    return linhas[0]
}

async function contarChatPorLer(usuarioId) {
    let [[{ total }]] = await conexao.query(
        `select count(*) as total from conversas_membros m
         join mensagens_internas i on i.conversa_id = m.conversa_id and i.id > greatest(m.lida_ate, m.limpa_ate)
         where m.usuario_id = ? and i.usuario_id <> m.usuario_id`,
        [usuarioId]
    )
    return total
}

async function listarPessoas(usuarioId) {
    let [pessoas] = await conexao.query(
        `select u.id, u.nome, u.imagem, n.nome as nivel, ${online} as online
         from usuarios u left join niveis_acesso n on n.id = u.nivel_acesso_id
         where u.bloqueado = 0 and u.id <> ? order by u.nome, u.id`,
        [usuarioId]
    )
    return pessoas
}

async function listarChats(usuarioId) {
    let [conversas] = await conexao.query(
        `select c.id, c.nome, c.todos, c.par is null as equipa, m.limpa_ate,
                (select max(id) from mensagens_internas where conversa_id = c.id and id > m.limpa_ate) as ultima_id,
                (select count(*) from mensagens_internas where conversa_id = c.id
                 and id > greatest(m.lida_ate, m.limpa_ate) and usuario_id <> m.usuario_id) as por_ler
         from conversas_membros m join conversas c on c.id = m.conversa_id where m.usuario_id = ?`,
        [usuarioId]
    )
    if (conversas.length === 0) return []

    let [membros] = await conexao.query(
        `select m.conversa_id, m.lida_ate, u.id, u.nome, u.imagem, u.bloqueado, n.nome as nivel, ${online} as online
         from conversas_membros m join usuarios u on u.id = m.usuario_id
         left join niveis_acesso n on n.id = u.nivel_acesso_id
         where m.conversa_id in (?) and u.id <> ? order by u.nome, u.id`,
        [conversas.map(c => c.id), usuarioId]
    )
    let ids = conversas.map(c => c.ultima_id).filter(Boolean)
    let [ultimas] = ids.length === 0 ? [[]] : await conexao.query(
        `select i.id, i.usuario_id, i.texto, i.anexo_nome, i.criada_em, u.nome as autor
         from mensagens_internas i join usuarios u on u.id = i.usuario_id where i.id in (?)`,
        [ids]
    )

    return conversas.map(({ ultima_id, ...c }) => {
        let outros = membros.filter(m => m.conversa_id === c.id)
        let ativos = outros.filter(m => !m.bloqueado)
        return {
            ...c,
            nome: c.equipa ? c.nome : outros[0]?.nome || "Conta eliminada",
            // ate onde todos os outros ja leram
            lida_por_todos: ativos.length === 0 ? 0 : Math.min(...ativos.map(m => m.lida_ate)),
            pode_escrever: Boolean(c.equipa) || ativos.length > 0,
            membros: ativos.map(({ id, nome, imagem, nivel, online }) => ({ id, nome, imagem, nivel, online })),
            ultima: ultimas.find(u => u.id === ultima_id) || null
        }
    }).sort((a, b) => (b.ultima?.id || 0) - (a.ultima?.id || 0) || b.id - a.id)
}

// as ultimas 50, as 50 antes de uma, ou tudo a partir de uma
async function verMensagens(conversaId, usuarioId, { antes, desde }) {
    let { limpa_ate } = await lerMembro(conversaId, usuarioId)
    let limite = desde ? 500 : 50
    let [mensagens] = await conexao.query(
        `select i.id, i.usuario_id, i.texto, i.anexo, i.anexo_nome, i.criada_em, u.nome as autor, u.imagem
         from mensagens_internas i join usuarios u on u.id = i.usuario_id
         where i.conversa_id = ? and i.id > ? and i.id < ? and i.id >= ? order by i.id desc limit ?`,
        [conversaId, limpa_ate, antes || 2147483647, desde || 0, limite]
    )
    let primeira = mensagens.at(-1)?.id
    let [anteriores] = !primeira ? [[]] : await conexao.query(
        "select id from mensagens_internas where conversa_id = ? and id > ? and id < ? limit 1", [conversaId, limpa_ate, primeira]
    )
    return {
        mensagens: mensagens.reverse().map(({ anexo, ...m }) => ({ ...m, anexo: anexo ? path.extname(anexo).slice(1) : null })),
        ha_mais: anteriores.length > 0
    }
}

async function pesquisarMensagens(usuarioId, termo) {
    let [mensagens] = await conexao.query(
        `select i.id, i.conversa_id, i.texto, i.anexo_nome, i.criada_em, u.nome as autor, i.usuario_id
         from conversas_membros m
         join mensagens_internas i on i.conversa_id = m.conversa_id and i.id > m.limpa_ate
         join usuarios u on u.id = i.usuario_id
         where m.usuario_id = ? and concat(i.texto, ' ', coalesce(i.anexo_nome, '')) like ?
         order by i.id desc limit 20`,
        [usuarioId, `%${termo.replace(/[\\%_]/g, "\\$&")}%`]
    )
    return mensagens
}

async function podeEscrever(conversaId, usuarioId) {
    let conversa = await lerMembro(conversaId, usuarioId)
    if (!conversa.par) return
    let [outros] = await conexao.query(
        `select u.id from conversas_membros m join usuarios u on u.id = m.usuario_id
         where m.conversa_id = ? and u.id <> ? and u.bloqueado = 0`,
        [conversaId, usuarioId]
    )
    if (outros.length === 0) throw erroPedido("esta pessoa já não usa o sistema")
}

async function enviarMensagem(conversaId, usuarioId, texto) {
    await podeEscrever(conversaId, usuarioId)
    let [resultado] = await conexao.query(
        "insert into mensagens_internas (conversa_id, usuario_id, texto) values (?, ?, ?)", [conversaId, usuarioId, texto]
    )
    return resultado.insertId
}

async function enviarAnexo(conversaId, usuarioId, dados, nome) {
    await podeEscrever(conversaId, usuarioId)
    let ficheiro = `${crypto.randomUUID()}.${tipoAnexo(dados)}`
    await fs.mkdir(pastaAnexos, { recursive: true })
    await fs.writeFile(path.join(pastaAnexos, ficheiro), dados)
    try {
        let [resultado] = await conexao.query(
            "insert into mensagens_internas (conversa_id, usuario_id, anexo, anexo_nome) values (?, ?, ?, ?)",
            [conversaId, usuarioId, ficheiro, nome]
        )
        return resultado.insertId
    } catch (erro) {
        await fs.rm(path.join(pastaAnexos, ficheiro), { force: true })
        throw erro
    }
}

async function lerAnexo(mensagemId, usuarioId) {
    let [linhas] = await conexao.query(
        `select i.anexo, i.anexo_nome from mensagens_internas i
         join conversas_membros m on m.conversa_id = i.conversa_id and m.usuario_id = ?
         where i.id = ? and i.id > m.limpa_ate and i.anexo is not null`,
        [usuarioId, mensagemId]
    )
    if (linhas.length === 0) throw erroPedido("ficheiro não encontrado", 404)
    return linhas[0]
}

async function marcarChatLido(conversaId, usuarioId, ate) {
    await lerMembro(conversaId, usuarioId)
    // nunca passa da ultima mensagem que existe
    await conexao.query(
        `update conversas_membros set lida_ate = greatest(lida_ate, least(?,
            (select coalesce(max(id), 0) from mensagens_internas where conversa_id = ?)))
         where conversa_id = ? and usuario_id = ?`,
        [ate, conversaId, conversaId, usuarioId]
    )
}

// so desaparece para quem limpa, os outros ficam com as mensagens
async function limparConversa(conversaId, usuarioId) {
    await lerMembro(conversaId, usuarioId)
    await conexao.query(
        `update conversas_membros set limpa_ate = (select coalesce(max(id), 0) from mensagens_internas where conversa_id = ?)
         where conversa_id = ? and usuario_id = ?`,
        [conversaId, conversaId, usuarioId]
    )
}

async function abrirPessoal(usuarioId, outroId) {
    if (usuarioId === outroId) throw erroPedido("escolhe outra pessoa")
    let [outros] = await conexao.query("select id from usuarios where id = ? and bloqueado = 0", [outroId])
    if (outros.length === 0) throw erroPedido("utilizador não encontrado", 404)

    let par = [usuarioId, outroId].sort((a, b) => a - b).join("-")
    return transacao(async (con) => {
        // se ja existir, devolve a mesma
        let [resultado] = await con.query(
            "insert into conversas (par) values (?) on duplicate key update id = last_insert_id(id)", [par]
        )
        await con.query(
            "insert into conversas_membros (conversa_id, usuario_id) values (?, ?), (?, ?) on duplicate key update conversa_id = conversa_id",
            [resultado.insertId, usuarioId, resultado.insertId, outroId]
        )
        return resultado.insertId
    })
}

// quem entra numa equipa nao fica com as mensagens antigas por ler
async function juntarMembros(con, conversaId, membros) {
    await con.query(
        `insert into conversas_membros (conversa_id, usuario_id, lida_ate)
         select ?, u.id, (select coalesce(max(id), 0) from mensagens_internas where conversa_id = ?)
         from usuarios u where u.id in (?) and u.bloqueado = 0
         on duplicate key update conversa_id = conversa_id`,
        [conversaId, conversaId, membros]
    )
}

async function criarEquipa(adminId, nome, membros) {
    return transacao(async (con) => {
        let [resultado] = await con.query("insert into conversas (nome) values (?)", [nome])
        await juntarMembros(con, resultado.insertId, [adminId, ...membros])
        return resultado.insertId
    })
}

async function lerEquipa(conversaId, adminId) {
    let conversa = await lerMembro(conversaId, adminId)
    if (conversa.par) throw erroPedido("esta conversa não é uma equipa")
    if (conversa.todos) throw erroPedido("a equipa de toda a loja não se altera")
}

async function alterarEquipa(conversaId, adminId, nome, membros) {
    await lerEquipa(conversaId, adminId)
    let todos = [adminId, ...membros]
    await transacao(async (con) => {
        await con.query("update conversas set nome = ? where id = ?", [nome, conversaId])
        await con.query("delete from conversas_membros where conversa_id = ? and usuario_id not in (?)", [conversaId, todos])
        await juntarMembros(con, conversaId, todos)
    })
}

async function eliminarEquipa(conversaId, adminId) {
    await lerEquipa(conversaId, adminId)
    let [anexos] = await conexao.query(
        "select anexo from mensagens_internas where conversa_id = ? and anexo is not null", [conversaId]
    )
    await conexao.query("delete from conversas where id = ?", [conversaId])
    for (let { anexo } of anexos) await fs.rm(path.join(pastaAnexos, anexo), { force: true })
}

// contas novas entram logo na equipa de toda a loja
async function entrarNaLoja(con, usuarioId) {
    let [equipas] = await con.query("select id from conversas where todos = 1")
    for (let { id } of equipas) await juntarMembros(con, id, [usuarioId])
}

module.exports = {
    pastaAnexos, tipoAnexo, contarChatPorLer, listarPessoas, listarChats, verMensagens, pesquisarMensagens,
    enviarMensagem, enviarAnexo, lerAnexo, marcarChatLido, limparConversa, abrirPessoal,
    criarEquipa, alterarEquipa, eliminarEquipa, entrarNaLoja
}
