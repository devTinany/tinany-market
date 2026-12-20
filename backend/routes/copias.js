const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const { responderErro } = require("../servicos/erros")
const { registarLog } = require("../servicos/permissaoService")
const { estadoCopias, fazerCopia, caminhoCopia } = require("../servicos/copiaService")

const router = express.Router()

router.use(verificarToken, verificarAdmin)

router.get("/", async (req, res) => {
    try {
        res.status(200).json(await estadoCopias())
    } catch (erro) {
        responderErro(res, erro, "erro ao ver as cópias de segurança")
    }
})

router.post("/", async (req, res) => {
    try {
        await fazerCopia()
        res.status(201).json(await estadoCopias())
    } catch (erro) {
        responderErro(res, erro, "erro ao fazer a cópia de segurança")
    }
})

router.get("/:nome", async (req, res) => {
    try {
        let caminho = await caminhoCopia(req.params.nome)
        if (!caminho) return res.status(404).json({ mensagem: "cópia não encontrada" })
        // leva todos os dados da loja, por isso fica registado quem a tirou
        await registarLog(req.usuario.id, "descarregou cópia de segurança", "copias", req.params.nome, req.ip, req.get("user-agent"))
        res.set("Cache-Control", "no-store")
        res.download(caminho, req.params.nome, { dotfiles: "allow" }, (erro) => {
            if (erro && !res.headersSent) responderErro(res, erro, "erro ao ver as cópias de segurança")
        })
    } catch (erro) {
        responderErro(res, erro, "erro ao ver as cópias de segurança")
    }
})

module.exports = router
