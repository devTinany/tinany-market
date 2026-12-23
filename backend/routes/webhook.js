const express = require("express")
const crypto = require("crypto")
const { guardarMensagens } = require("../servicos/mensagemService")

const router = express.Router()

const igual = (a, b) => {
    let [x, y] = [Buffer.from(String(a || "")), Buffer.from(String(b || ""))]
    return x.length === y.length && crypto.timingSafeEqual(x, y)
}

// sem as chaves no .env a entrada de mensagens fica fechada
router.use((req, res, next) => {
    if (!process.env.WHATSAPP_VERIFY_TOKEN || !process.env.WHATSAPP_APP_SECRET) return res.sendStatus(404)
    next()
})

// a Meta confirma o endereco uma vez
router.get("/", (req, res) => {
    let certo = req.query["hub.mode"] === "subscribe" && igual(req.query["hub.verify_token"], process.env.WHATSAPP_VERIFY_TOKEN)
    // o desafio da meta e um numero; outra coisa nao se devolve
    let desafio = String(req.query["hub.challenge"] || "")
    if (!certo || !/^\d{1,64}$/.test(desafio)) return res.sendStatus(403)
    res.status(200).type("text/plain").send(desafio)
})

router.post("/", async (req, res) => {
    let corpo = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
    let assinatura = "sha256=" + crypto.createHmac("sha256", process.env.WHATSAPP_APP_SECRET).update(corpo).digest("hex")
    if (!igual(req.get("x-hub-signature-256"), assinatura)) return res.sendStatus(401)

    let dados
    try {
        dados = JSON.parse(corpo.toString("utf8"))
    } catch {
        return res.sendStatus(400)
    }
    try {
        await guardarMensagens(dados)
        res.sendStatus(200)
    } catch (erro) {
        console.error("erro ao guardar mensagens:", erro)
        res.sendStatus(500)
    }
})

module.exports = router
