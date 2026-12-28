const express = require("express")
const verificarToken = require("../middleware/auth")
const permissao = require("../middleware/permissao")
const { responderErro } = require("../servicos/erros")
const { contarPorRepor, produtosPorRepor } = require("../servicos/relatorioService")
const { lerPreferencias } = require("../servicos/preferenciaService")
const { contarAVencer } = require("../servicos/validadeService")
const { contarPorLer } = require("../servicos/mensagemService")
const { contarChatPorLer } = require("../servicos/chatService")

const router = express.Router()

router.use(verificarToken)

// numeros do sino, so do que a pessoa quer ser avisada
router.get("/resumo", async (req, res) => {
    try {
        let [{ baixo, esgotados }, validades, mensagens, chat, avisos] = await Promise.all([
            contarPorRepor(), contarAVencer(), contarPorLer(), contarChatPorLer(req.usuario.id), lerPreferencias(req.usuario.id)
        ])
        res.status(200).json({
            stock: avisos.avisar_stock ? baixo + esgotados : 0,
            validades: avisos.avisar_stock ? validades : 0,
            mensagens: avisos.avisar_mensagens ? mensagens : 0,
            chat: avisos.avisar_mensagens ? chat : 0
        })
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
