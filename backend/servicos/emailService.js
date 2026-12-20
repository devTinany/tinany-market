const nodemailer = require("nodemailer")

const emailLigado = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM && process.env.FRONTEND_URL)

function criarTransporte({ SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env) {
    let porta = Number(SMTP_PORT) || 587
    return nodemailer.createTransport({
        host: SMTP_HOST,
        port: porta,
        secure: porta === 465,
        auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined
    })
}

function enviar(para, assunto, texto) {
    return criarTransporte().sendMail({ from: process.env.SMTP_FROM, to: para, subject: assunto, text: texto })
}

module.exports = { emailLigado, criarTransporte, enviar }
