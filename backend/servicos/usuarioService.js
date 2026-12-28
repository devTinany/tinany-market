const bcrypt = require("bcrypt")
const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { erroPedido } = require("./erros")
const { terminarSessoes } = require("./sessaoService")
const { esquecerAcessos } = require("./memoria")
const { lerPreferencias } = require("./preferenciaService")
const { apagarFicheiro } = require("./imagemService")
const { entrarNaLoja } = require("./chatService")
const { contar, esquecer } = require("./tentativas")
const { garantirTabela, apagarRecuperacoes } = require("./recuperacaoService")

// sem conta compara na mesma, para o tempo nao dizer se o email existe
const hashVazio = bcrypt.hashSync("sem conta", 10)
const senhaCerta = async (senha, hash) => (await bcrypt.compare(senha, hash || hashVazio)) && Boolean(hash)

// email repetido da uma mensagem clara
async function semRepetidos(gravar) {
    try {
        return await gravar()
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") throw erroPedido("já existe uma conta com esse email", 409)
        throw erro
    }
}

async function lerNivel(nivelId) {
    let [niveis] = await conexao.query("select id, nome from niveis_acesso where id = ?", [nivelId])
    if (niveis.length === 0) throw erroPedido("nível inválido")
    return { id: nivelId, tipo: niveis[0].nome === "admin" ? "admin" : "funcionario" }
}

// usado tambem pelo script criar-admin
async function criarUsuario(nome, email, senha, nomeNivel = "operador") {
    let [[nivel]] = await conexao.query("select id from niveis_acesso where nome = ?", [nomeNivel])
    return criarConta({ nome, email, senha, nivelId: nivel.id })
}

async function criarConta({ nome, email, senha, nivelId }) {
    let nivel = await lerNivel(nivelId)
    let senhaHash = await bcrypt.hash(senha, 10)
    return semRepetidos(() => transacao(async (con) => {
        let [resultado] = await con.query(
            "insert into usuarios (nome, email, senha, tipo, nivel_acesso_id) values (?, ?, ?, ?, ?)",
            [nome, email, senhaHash, nivel.tipo, nivel.id]
        )
        await entrarNaLoja(con, resultado.insertId)
        return { id: resultado.insertId, nome, email, tipo: nivel.tipo }
    }))
}

async function listarUsuarios() {
    let [usuarios] = await conexao.query(
        `select u.id, u.nome, u.email, u.tipo, u.imagem, u.bloqueado, u.senha is not null as tem_senha,
                u.nivel_acesso_id, n.nome as nivel
         from usuarios u left join niveis_acesso n on n.id = u.nivel_acesso_id order by u.bloqueado, u.nome, u.id`
    )
    return usuarios
}

async function alterarConta(id, { nome, email, senha, nivelId, bloqueado }, adminId) {
    let nivel = await lerNivel(nivelId)
    let senhaHash = senha ? await bcrypt.hash(senha, 10) : null
    await garantirTabela()

    await semRepetidos(() => transacao(async (con) => {
        let [contas] = await con.query("select tipo, senha, bloqueado from usuarios where id = ? for update", [id])
        if (contas.length === 0) throw erroPedido("utilizador não encontrado", 404)
        if (id === adminId && (nivel.tipo !== "admin" || bloqueado)) {
            throw erroPedido("não podes bloquear a tua conta nem tirar-lhe o nível admin")
        }
        if (contas[0].bloqueado && !bloqueado && !senhaHash && !contas[0].senha) {
            throw erroPedido("esta conta não tem senha, escolhe uma para a desbloquear")
        }
        let novos = { nome, email, tipo: nivel.tipo, nivel_acesso_id: nivel.id, bloqueado }
        if (senhaHash) novos.senha = senhaHash
        await con.query("update usuarios set ? where id = ?", [novos, id])

        // quem fica sem acesso ou com outra senha tem de sair
        if (bloqueado || (senhaHash && id !== adminId)) await terminarSessoes(id, "", con)
        if (bloqueado || senhaHash) await apagarRecuperacoes(con, id)
    }))
    esquecerAcessos()
}

async function eliminarUsuario(id) {
    let [contas] = await conexao.query("select imagem from usuarios where id = ?", [id])
    if (contas.length === 0) return false
    try {
        await conexao.query("delete from usuarios where id = ?", [id])
    } catch (erro) {
        if (erro.code === "ER_ROW_IS_REFERENCED_2") {
            throw erroPedido("esta conta tem vendas ou outros registos. Bloqueia-a em vez de a eliminar", 409)
        }
        throw erro
    }
    esquecerAcessos()
    await apagarFicheiro(contas[0].imagem)
    return true
}

async function loginUsuario(email, senha) {
    let [contas] = await conexao.query("select id, senha, bloqueado from usuarios where email = ?", [email])
    if (!(await senhaCerta(senha, contas[0]?.senha))) return null
    if (contas[0].bloqueado) throw erroPedido("esta conta está bloqueada, fala com o administrador", 403)
    return dadosSessao(contas[0].id)
}

// o que o frontend guarda enquanto a pessoa esta dentro
async function dadosSessao(id) {
    let [[conta]] = await conexao.query("select id, nome, email, tipo, imagem from usuarios where id = ?", [id])
    return { ...conta, preferencias: await lerPreferencias(id) }
}

async function verPerfil(id) {
    let [[perfil]] = await conexao.query(
        `select u.nome, u.email, u.telefone, date_format(u.data_nascimento, '%Y-%m-%d') as data_nascimento, u.genero,
                u.localizacao, u.codigo_postal, u.imagem, n.nome as nivel,
                (select max(data_abertura) from caixas where usuario_id = u.id and status = 'aberto') as caixa_desde
         from usuarios u left join niveis_acesso n on n.id = u.nivel_acesso_id where u.id = ?`,
        [id]
    )
    let [[mes]] = await conexao.query(
        `select count(*) as vendas, coalesce(sum(total), 0) as total from vendas
         where usuario_id = ? and status = 'paga'
         and data_venda >= date_format(now(), '%Y-%m-01') and data_venda <= now()`,
        [id]
    )
    return { ...perfil, vendas_mes: mes.vendas, total_mes: Number(mes.total) }
}

async function confirmarSenha(id, senha) {
    let [[conta]] = await conexao.query("select email, senha from usuarios where id = ?", [id])
    if (typeof senha !== "string" || !senha) return { email: conta.email, certa: false }
    contar(`senha|${id}`, 5)
    let certa = await senhaCerta(senha, conta.senha)
    if (certa) esquecer(`senha|${id}`)
    return { email: conta.email, certa }
}

async function guardarPerfil(id, dados, senhaAtual) {
    // o email serve para entrar, por isso mudar pede a senha
    let { email, certa } = await confirmarSenha(id, senhaAtual)
    if (dados.email !== email && !certa) throw erroPedido("para mudar o email escreve a tua senha atual")
    await semRepetidos(() => conexao.query("update usuarios set ? where id = ?", [dados, id]))
    esquecerAcessos()
    return dadosSessao(id)
}

async function mudarSenha(id, atual, nova, sessaoId) {
    let { certa } = await confirmarSenha(id, atual)
    if (!certa) throw erroPedido("a senha atual não está certa")
    let senhaHash = await bcrypt.hash(nova, 10)
    await garantirTabela()
    await transacao(async (con) => {
        await con.query("update usuarios set senha = ? where id = ?", [senhaHash, id])
        await apagarRecuperacoes(con, id)
        await terminarSessoes(id, sessaoId, con)
    })
    esquecerAcessos()
}

module.exports = {
    criarUsuario, criarConta, listarUsuarios, alterarConta, eliminarUsuario,
    loginUsuario, dadosSessao, verPerfil, guardarPerfil, mudarSenha
}
