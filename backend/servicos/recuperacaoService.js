const crypto = require("crypto")
const bcrypt = require("bcrypt")
const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { emailLigado, enviar } = require("./emailService")
const { erroPedido } = require("./erros")
const { lerPreferencias } = require("./preferenciaService")
const { terminarSessoes } = require("./sessaoService")
const { esquecerAcessos } = require("./memoria")
const { garantirMigracao } = require("./migracaoService")

const emails = {
    pt: {
        assunto: "Código para mudar a senha da Tinany Market",
        texto: (nome, codigo) => `Olá ${nome},\n\nO teu código é ${codigo}\n\nEscreve-o na página onde pediste para mudar a senha. Só funciona durante 10 minutos.\n\n` +
            "Se não pediste isto, ignora esta mensagem e não dês o código a ninguém. A tua senha continua a mesma."
    },
    en: {
        assunto: "Code to change your Tinany Market password",
        texto: (nome, codigo) => `Hello ${nome},\n\nYour code is ${codigo}\n\nType it on the page where you asked to change your password. It only works for 10 minutes.\n\n` +
            "If you did not ask for this, ignore this message and do not give the code to anyone. Your password stays the same."
    },
    fr: {
        assunto: "Code pour changer votre mot de passe Tinany Market",
        texto: (nome, codigo) => `Bonjour ${nome},\n\nVotre code est ${codigo}\n\nSaisissez-le sur la page où vous avez demandé à changer le mot de passe. Il ne fonctionne que pendant 10 minutes.\n\n` +
            "Si vous n'avez pas demandé cela, ignorez ce message et ne donnez le code à personne. Votre mot de passe reste le même."
    }
}

const TENTATIVAS = 5
const garantirTabela = () => garantirMigracao("013_codigo_recuperacao.sql")
const resumo = (chave) => crypto.createHash("sha256").update(chave).digest("hex")

// so ha um milhao de codigos, por isso o resumo leva tambem o segredo do servidor
const resumoCodigo = (id, codigo) => crypto.createHmac("sha256", process.env.JWT_SECRET).update(`${id}:${codigo}`).digest("hex")

async function pedirRecuperacao(email) {
    let [contas] = await conexao.query("select id, nome, email from usuarios where email = ? and bloqueado = 0", [email])
    if (contas.length === 0) return
    let conta = contas[0]
    await garantirTabela()

    // um email de cada vez, para ninguem encher a caixa de outra pessoa
    let [recentes] = await conexao.query(
        "select 1 from codigos_recuperacao where usuario_id = ? and criado_em > now() - interval 1 minute", [conta.id]
    )
    if (recentes.length > 0) return

    let codigo = String(crypto.randomInt(1000000)).padStart(6, "0")
    await conexao.query("replace into codigos_recuperacao (usuario_id, codigo) values (?, ?)", [conta.id, resumoCodigo(conta.id, codigo)])
    let modelo = emails[(await lerPreferencias(conta.id)).idioma]
    await enviar(conta.email, modelo.assunto, modelo.texto(conta.nome, codigo))
}

// o codigo certo troca-se por uma chave comprida, que serve uma vez para mudar a senha
async function confirmarCodigo(email, codigo) {
    await garantirTabela()
    // o erro so sai depois da transacao, senao a tentativa falhada nao ficava contada
    let chave = await transacao(async (con) => {
        let [[pedido]] = await con.query(
            `select c.usuario_id, c.codigo from codigos_recuperacao c join usuarios u on u.id = c.usuario_id
             where u.email = ? and u.bloqueado = 0 and c.tentativas < ? and c.criado_em > now() - interval 10 minute for update`,
            [email, TENTATIVAS]
        )
        if (!pedido) return null
        let id = pedido.usuario_id
        if (!crypto.timingSafeEqual(Buffer.from(pedido.codigo), Buffer.from(resumoCodigo(id, codigo)))) {
            await con.query("update codigos_recuperacao set tentativas = tentativas + 1 where usuario_id = ?", [id])
            return null
        }
        let nova = crypto.randomBytes(32).toString("hex")
        await con.query("delete from codigos_recuperacao where usuario_id = ?", [id])
        await con.query("replace into recuperacoes_senha (usuario_id, codigo) values (?, ?)", [id, resumo(nova)])
        return nova
    })
    if (!chave) throw erroPedido("esse código não está certo ou já passou o tempo")
    return chave
}

// quem muda a senha ou fica bloqueado perde os pedidos que tinha
async function apagarRecuperacoes(con, id) {
    await con.query("delete from recuperacoes_senha where usuario_id = ?", [id])
    await con.query("delete from codigos_recuperacao where usuario_id = ?", [id])
}

async function usarRecuperacao(chave, senha) {
    await garantirTabela()
    let senhaHash = await bcrypt.hash(senha, 10)
    await transacao(async (con) => {
        let [pedidos] = await con.query(
            `select r.usuario_id from recuperacoes_senha r join usuarios u on u.id = r.usuario_id
             where r.codigo = ? and r.criada_em > now() - interval 30 minute and u.bloqueado = 0 for update`,
            [resumo(chave)]
        )
        if (pedidos.length === 0) throw erroPedido("o pedido já não é válido, pede outro código")
        let id = pedidos[0].usuario_id
        await con.query("update usuarios set senha = ? where id = ?", [senhaHash, id])
        await apagarRecuperacoes(con, id)
        await terminarSessoes(id, "", con)
    })
    esquecerAcessos()
}

module.exports = { emailLigado, garantirTabela, pedirRecuperacao, confirmarCodigo, usarRecuperacao, apagarRecuperacoes }
