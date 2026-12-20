const express = require("express")
const verificarToken = require("../middleware/auth")
const permissao = require("../middleware/permissao")
const { responderErro } = require("../servicos/erros")
const { listarConversas, verConversa, marcarLidas } = require("../servicos/mensagemService")

const router = express.Router()

router.use(verificarToken, permissao("clientes", "ver"))

router.param("telefone", (req, res, next, telefone) => {
    if (!/^\d{6,15}$/.test(telefone)) return res.status(400).json({ mensagem: "número inválido" })
    next()
})

router.get("/", async (req, res) => {
    try {
        let ligado = Boolean(process.env.WHATSAPP_VERIFY_TOKEN && process.env.WHATSAPP_APP_SECRET)
        res.status(200).json({ ligado, conversas: await listarConversas() })
    } catch (erro) {
        responderErro(res, erro, "erro ao listar mensagens")
    }
})

router.get("/:telefone", async (req, res) => {
    try {
        res.status(200).json(await verConversa(req.params.telefone))
    } catch (erro) {
        responderErro(res, erro, "erro ao buscar mensagens")
    }
})

router.put("/:telefone/lidas", async (req, res) => {
    let { ate } = req.body || {}
    if (!Number.isInteger(ate) || ate <= 0) return res.status(400).json({ mensagem: "dados inválidos" })
    try {
        await marcarLidas(req.params.telefone, ate)
        res.status(200).json({ mensagem: "mensagens lidas" })
    } catch (erro) {
        responderErro(res, erro, "erro ao marcar as mensagens")
    }
})

module.exports = router
