const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const { responderErro } = require("../servicos/erros")
const { tabelas, listarAuditoria } = require("../servicos/auditoriaService")

const router = express.Router()

router.use(verificarToken, verificarAdmin)

const texto = (v) => (typeof v === "string" ? v.trim() : "")
const dataValida = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d))

// so se le: a auditoria nao se muda nem se apaga
router.get("/", async (req, res) => {
    let filtros = {
        tabela: texto(req.query.tabela),
        acao: texto(req.query.acao),
        inicio: texto(req.query.inicio),
        fim: texto(req.query.fim),
        registoId: Math.floor(Number(req.query.registo_id)) || null,
        usuarioId: Math.floor(Number(req.query.usuario_id)) || null
    }
    if (filtros.tabela && !tabelas.includes(filtros.tabela)) return res.status(400).json({ mensagem: "tabela inválida" })
    if (filtros.acao.length > 20) return res.status(400).json({ mensagem: "ação inválida" })
    if ((filtros.inicio && !dataValida(filtros.inicio)) || (filtros.fim && !dataValida(filtros.fim))) {
        return res.status(400).json({ mensagem: "data inválida" })
    }
    let pagina = Math.max(1, Math.floor(Number(req.query.pagina)) || 1)
    let limite = Math.min(100, Math.max(1, Math.floor(Number(req.query.limite)) || 20))
    try {
        res.status(200).json(await listarAuditoria(filtros, pagina, limite))
    } catch (erro) {
        responderErro(res, erro, "erro ao ler a auditoria")
    }
})

module.exports = router
