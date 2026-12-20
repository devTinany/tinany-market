const express = require("express")
const verificarToken = require("../middleware/auth")
const permissao = require("../middleware/permissao")
const { responderErro } = require("../servicos/erros")
const { contarStock, produtosPorRepor } = require("../servicos/relatorioService")
const { contarPorLer } = require("../servicos/mensagemService")

const router = express.Router()

router.use(verificarToken)

// numeros do sino
router.get("/resumo", async (req, res) => {
    try {
        let [{ baixo, esgotados }, mensagens] = await Promise.all([contarStock(), contarPorLer()])
        res.status(200).json({ stock: baixo + esgotados, mensagens })
    } catch (erro) {
        responderErro(res, erro, "erro ao buscar notificações")
    }
})

router.get("/alertas", permissao("produtos", "ver"), async (req, res) => {
    try {
        res.status(200).json(await produtosPorRepor())
    } catch (erro) {
        responderErro(res, erro, "erro ao buscar alertas")
    }
})

module.exports = router
