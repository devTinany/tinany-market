const express = require("express")
const verificarToken = require("../middleware/auth")
const { verificarPermissao } = require("../servicos/permissaoService")
const { responderErro } = require("../servicos/erros")
const { dashboard } = require("../servicos/relatorioService")

const router = express.Router()

// quem nao ve relatorios ve so as suas vendas; o lucro e so para o admin
router.get("/", verificarToken, async (req, res) => {
    try {
        let veTudo = await verificarPermissao(req.usuario.id, "relatorios", "ver")
        let dados = await dashboard(req.query.periodo || "Hoje", {
            usuarioId: veTudo ? null : req.usuario.id,
            verLucro: veTudo && req.usuario.tipo === "admin"
        })
        if (!dados) return res.status(400).json({ mensagem: "período inválido" })
        res.status(200).json(dados)
    } catch (erro) {
        responderErro(res, erro, "erro ao carregar o dashboard")
    }
})

module.exports = router
