const fs = require("fs")
const path = require("path")
const { escapeId } = require("mysql2")
const conexao = require("../database/conexao")

// so estas tabelas entram na auditoria
const tabelas = [
    "produtos", "categorias", "fornecedores", "clientes", "usuarios", "permissoes", "configuracoes_loja",
    "promocoes", "vendas", "encomendas", "caixas", "movimentos_caixa"
]
// nunca se guarda o valor, so que mudou
const escondidos = ["senha"]
// colunas que mudam sozinhas e so fazem barulho
const ignorados = ["por_repor"]

// bases antigas podem ainda nao ter a tabela: cria-a da migracao, uma vez
let pronta
function garantirTabela() {
    pronta ||= conexao.query(fs.readFileSync(path.join(__dirname, "../database/migracoes/011_auditoria.sql"), "utf8").replace(/^set names .*;$/m, ""))
        .catch((erro) => { pronta = null; throw erro })
    return pronta
}

// "onde" e o id ou um objeto com as colunas que identificam a linha
async function lerRegisto(tabela, onde, con = conexao) {
    if (!tabelas.includes(tabela)) throw new Error(`tabela sem auditoria: ${tabela}`)
    let filtro = typeof onde === "object" ? onde : { id: onde }
    let condicoes = Object.keys(filtro).map(campo => `${escapeId(campo)} = ?`).join(" and ")
    let [linhas] = await con.query(`select * from ${escapeId(tabela)} where ${condicoes} limit 1`, Object.values(filtro))
    return linhas[0] ? limpar(linhas[0]) : null
}

function limpar(linha) {
    let limpa = {}
    for (let [campo, valor] of Object.entries(linha)) {
        if (ignorados.includes(campo)) continue
        limpa[campo] = valor instanceof Date ? valor.toISOString() : Buffer.isBuffer(valor) ? "(ficheiro)" : valor
    }
    return limpa
}

// so os campos que mudaram, para se ler depressa o que aconteceu
function diferencas(antes, depois) {
    if (!antes || !depois) {
        let linha = antes || depois
        if (!linha) return { antes: null, depois: null }
        let semEscondidos = Object.fromEntries(Object.entries(linha).filter(([campo]) => !escondidos.includes(campo)))
        return antes ? { antes: semEscondidos, depois: null } : { antes: null, depois: semEscondidos }
    }
    let a = {}, d = {}
    for (let campo of new Set([...Object.keys(antes), ...Object.keys(depois)])) {
        if (JSON.stringify(antes[campo]) === JSON.stringify(depois[campo])) continue
        let esconder = escondidos.includes(campo)
        a[campo] = esconder ? "(escondida)" : antes[campo] ?? null
        d[campo] = esconder ? "(alterada)" : depois[campo] ?? null
    }
    return Object.keys(d).length ? { antes: a, depois: d } : null
}

async function gravar({ usuarioId, acao, tabela, registoId, antes, depois, motivo, ip }) {
    let mudou = diferencas(antes, depois)
    if (!mudou) return false
    await garantirTabela()
    await conexao.query(
        `insert into auditoria (usuario_id, usuario_nome, acao, tabela, registo_id, antes, depois, motivo, ip)
         values (?, (select nome from usuarios where id = ?), ?, ?, ?, ?, ?, ?, ?)`,
        [usuarioId, usuarioId, acao, tabela, registoId ?? null,
            mudou.antes && JSON.stringify(mudou.antes), mudou.depois && JSON.stringify(mudou.depois),
            motivo ? String(motivo).slice(0, 255) : null, ip || null]
    )
    return true
}

async function listarAuditoria(filtros, pagina, limite) {
    await garantirTabela()
    let condicoes = [], valores = []
    if (filtros.tabela) { condicoes.push("tabela = ?"); valores.push(filtros.tabela) }
    if (filtros.registoId) { condicoes.push("registo_id = ?"); valores.push(filtros.registoId) }
    if (filtros.usuarioId) { condicoes.push("usuario_id = ?"); valores.push(filtros.usuarioId) }
    if (filtros.acao) { condicoes.push("acao = ?"); valores.push(filtros.acao) }
    if (filtros.inicio) { condicoes.push("criado_em >= ?"); valores.push(filtros.inicio) }
    if (filtros.fim) { condicoes.push("criado_em < ? + interval 1 day"); valores.push(filtros.fim) }
    let onde = condicoes.length ? `where ${condicoes.join(" and ")}` : ""

    let [[{ total }]] = await conexao.query(`select count(*) as total from auditoria ${onde}`, valores)
    let [registos] = await conexao.query(
        `select id, usuario_id, usuario_nome, acao, tabela, registo_id, antes, depois, motivo, ip, criado_em
         from auditoria ${onde} order by id desc limit ? offset ?`,
        [...valores, limite, (pagina - 1) * limite]
    )
    // o mysql devolve o json ja lido, mas outras bases devolvem texto
    let ler = (v) => (typeof v === "string" ? JSON.parse(v) : v)
    registos = registos.map(r => ({ ...r, antes: ler(r.antes), depois: ler(r.depois) }))
    return { registos, total, pagina, limite, totalPaginas: Math.ceil(total / limite) }
}

module.exports = { tabelas, garantirTabela, lerRegisto, diferencas, gravar, listarAuditoria }
