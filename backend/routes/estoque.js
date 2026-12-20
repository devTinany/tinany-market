const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const { listarTodoHistorico } = require("../servicos/produtoService")

const router = express.Router()

router.get("/historico", verificarToken, verificarAdmin, async (req, res) => {
    try {
        res.status(200).json(await listarTodoHistorico())
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar historico" })
    }
})

module.exports = router
