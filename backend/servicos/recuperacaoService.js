const crypto = require("crypto")
const bcrypt = require("bcrypt")
const nodemailer = require("nodemailer")
const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { erroPedido } = require("./erros")
const { terminarSessoes } = require("./sessaoService")

const emailLigado = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM && process.env.FRONTEND_URL)
const resumo = (codigo) => crypto.createHash("sha256").update(codigo).digest("hex")

function enviar(para, assunto, texto) {
    let porta = Number(process.env.SMTP_PORT) || 587
    let transporte = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: porta,
        secure: porta === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
    })
    return transporte.sendMail({ from: process.env.SMTP_FROM, to: para, subject: assunto, text: texto })
}

async function pedirRecuperacao(email) {
    let [contas] = await conexao.query("select id, nome, email from usuarios where email = ? and bloqueado = 0", [email])
    if (contas.length === 0) return
    let conta = contas[0]

    // um email de cada vez, para ninguem encher a caixa de outra pessoa
    let [recentes] = await conexao.query(
        "select 1 from recuperacoes_senha where usuario_id = ? and criada_em > now() - interval 2 minute", [conta.id]
    )
    if (recentes.length > 0) return

    let codigo = crypto.randomBytes(32).toString("hex")
    await conexao.query("replace into recuperacoes_senha (usuario_id, codigo) values (?, ?)", [conta.id, resumo(codigo)])
    let link = `${process.env.FRONTEND_URL.replace(/\/$/, "")}/recuperacao/nova?codigo=${codigo}`
    await enviar(conta.email, "Recuperar a senha do SmartPOS",
        `Olá ${conta.nome},\n\nPara escolher uma senha nova abre este link. Só funciona durante 30 minutos e uma vez.\n\n${link}\n\n` +
        "Se não pediste isto, ignora esta mensagem. A tua senha continua a mesma."
    )
}

async function usarRecuperacao(codigo, senha) {
    let senhaHash = await bcrypt.hash(senha, 10)
    await transacao(async (con) => {
        let [pedidos] = await con.query(
            `select r.usuario_id from recuperacoes_senha r join usuarios u on u.id = r.usuario_id
             where r.codigo = ? and r.criada_em > now() - interval 30 minute and u.bloqueado = 0 for update`,
            [resumo(codigo)]
        )
        if (pedidos.length === 0) throw erroPedido("este link já não é válido, pede outro")
        let id = pedidos[0].usuario_id
        await con.query("update usuarios set senha = ? where id = ?", [senhaHash, id])
        await con.query("delete from recuperacoes_senha where usuario_id = ?", [id])
        await terminarSessoes(id, "", con)
    })
}

module.exports = { emailLigado, pedirRecuperacao, usarRecuperacao }
