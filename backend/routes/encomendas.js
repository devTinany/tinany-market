const express = require("express")
const verificarToken = require("../middleware/auth")
const permissao = require("../middleware/permissao")
const idempotencia = require("../middleware/idempotencia")
const auditoria = require("../middleware/auditoria")
const avisarDepois = require("../middleware/avisar")
const { responderErro } = require("../servicos/erros")
const {
    criarEncomenda,
    listarEncomendas,
    verDetalhesEncomenda,
    atualizarEstado,
    entregarEncomenda
} = require("../servicos/encomendaService")

const router = express.Router()

router.use(verificarToken)

router.param("id", (req, res, next, id) => {
    req.encomendaId = Number(id)
    if (!Number.isInteger(req.encomendaId) || req.encomendaId <= 0) return res.status(400).json({ mensagem: "id inválido" })
    next()
})

const estados = ["pendente", "em_preparacao", "pronta", "entregue", "cancelada"]
const texto = (v) => (typeof v === "string" ? v.trim() : "")

// data e hora no formato 2026-12-31T15:30
function lerPrevisao(valor) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor)) return null
    let data = new Date(valor)
    return Number.isNaN(data.getTime()) || data < new Date() ? null : data
}

router.post("/", avisarDepois("vendas", "stock"), permissao("vendas", "criar"), idempotencia(), async (req, res) => {
    let { cliente_id, total } = req.body || {}
    let observacoes = texto(req.body?.observacoes)
    let previsao = texto(req.body?.data_previsao)
    let dataPrevisao = previsao ? lerPrevisao(previsao) : null

    if (!Number.isInteger(cliente_id) || cliente_id <= 0) return res.status(400).json({ mensagem: "escolhe o cliente da encomenda" })
    if (previsao && !dataPrevisao) return res.status(400).json({ mensagem: "a data de entrega tem de ser no futuro" })
    if (observacoes.length > 500) return res.status(400).json({ mensagem: "as observações são demasiado longas" })

    try {
        let encomenda = await criarEncomenda(req.usuario.id, {
            clienteId: cliente_id, observacoes: observacoes || null, dataPrevisao, total
        })
        res.status(201).json({ mensagem: "encomenda criada", encomenda })
    } catch (erro) {
        responderErro(res, erro, "erro ao criar a encomenda")
    }
})

router.get("/", permissao("vendas", "ver"), async (req, res) => {
    let filtros = {
        estado: texto(req.query.estado),
        pesquisa: texto(req.query.pesquisa),
        clienteId: Math.floor(Number(req.query.cliente_id)) || null
    }
    if (filtros.estado && !estados.includes(filtros.estado)) return res.status(400).json({ mensagem: "estado inválido" })
    let pagina = Math.max(1, Math.floor(Number(req.query.pagina)) || 1)
    let limite = Math.min(100, Math.max(1, Math.floor(Number(req.query.limite)) || 10))

    try {
        res.status(200).json(await listarEncomendas(filtros, pagina, limite))
    } catch (erro) {
        responderErro(res, erro, "erro ao listar encomendas")
    }
})

router.get("/:id", permissao("vendas", "ver"), async (req, res) => {
    try {
        let encomenda = await verDetalhesEncomenda(req.encomendaId)
        if (!encomenda) return res.status(404).json({ mensagem: "encomenda não encontrada" })
        res.status(200).json(encomenda)
    } catch (erro) {
        responderErro(res, erro, "erro ao buscar encomenda")
    }
})

router.put("/:id/estado", avisarDepois("vendas", "stock"), permissao("vendas", "criar"), auditoria("encomendas", "editar", { motivo: (req) => req.body?.observacoes }), async (req, res) => {
    let { estado } = req.body || {}
    let observacoes = texto(req.body?.observacoes)
    if (!estados.includes(estado)) return res.status(400).json({ mensagem: "estado inválido" })
    if (observacoes.length > 500) return res.status(400).json({ mensagem: "as observações são demasiado longas" })

    try {
        let resultado = await atualizarEstado(req.encomendaId, estado, req.usuario.id, observacoes)
        res.status(200).json({ mensagem: "estado atualizado", resultado })
    } catch (erro) {
        responderErro(res, erro, "erro ao atualizar a encomenda")
    }
})

router.post("/:id/entregar", avisarDepois("vendas", "stock"), permissao("vendas", "criar"), auditoria("encomendas", "entregar"), async (req, res) => {
    try {
        let venda = await entregarEncomenda(req.encomendaId, req.usuario.id)
        res.status(200).json({ mensagem: "encomenda entregue", venda })
    } catch (erro) {
        responderErro(res, erro, "erro ao entregar a encomenda")
    }
})

module.exports = router
