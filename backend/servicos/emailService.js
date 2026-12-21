const nodemailer = require("nodemailer")

// com BREVO_API_KEY o email sai pela api do brevo, para servidores que bloqueiam o smtp (Render gratis)
const pelaApi = () => Boolean(process.env.BREVO_API_KEY)
const emailLigado = () => Boolean((process.env.SMTP_HOST || pelaApi()) && process.env.SMTP_FROM && process.env.FRONTEND_URL)

function criarTransporte({ SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env) {
    let porta = Number(SMTP_PORT) || 587
    return nodemailer.createTransport({
        host: SMTP_HOST,
        port: porta,
        secure: porta === 465,
        auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined
    })
}

// "Tinany Market <loja@exemplo.com>" ou so o email
function remetente() {
    let de = process.env.SMTP_FROM.trim()
    let partes = de.match(/^(.*)<([^>]+)>$/)
    return partes ? { name: partes[1].trim(), email: partes[2].trim() } : { email: de }
}

async function enviarPelaApi(para, assunto, texto) {
    let resposta = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": process.env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ sender: remetente(), to: [{ email: para }], subject: assunto, textContent: texto }),
        signal: AbortSignal.timeout(15000)
    })
    if (!resposta.ok) throw new Error(`brevo respondeu ${resposta.status}: ${(await resposta.text()).slice(0, 200)}`)
}

function enviar(para, assunto, texto) {
    if (pelaApi()) return enviarPelaApi(para, assunto, texto)
    return criarTransporte().sendMail({ from: process.env.SMTP_FROM, to: para, subject: assunto, text: texto })
}

module.exports = { emailLigado, criarTransporte, enviar }
