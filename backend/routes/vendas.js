const express = require("express")
const verificarToken = require("../middleware/auth")
const permissao = require("../middleware/permissao")
const idempotencia = require("../middleware/idempotencia")
const auditoria = require("../middleware/auditoria")
const avisarDepois = require("../middleware/avisar")
const { processarPagamento, obterPagamentosVenda } = require("../servicos/pagamentoService")
const { gerarReciboTexto, gerarReciboPDF } = require("../servicos/reciboService")
const { lerLoja } = require("../servicos/lojaService")
const { lerPreferencias } = require("../servicos/preferenciaService")
const { registarLog } = require("../servicos/permissaoService")
const { responderErro } = require("../servicos/erros")
const { finalizarVenda, cancelarVenda, listarVendas, verDetalhesVenda } = require("../servicos/vendaService")

const router = express.Router()

router.use(verificarToken)

const dataValida = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d))

router.param("id", (req, res, next, id) => {
    req.vendaId = Number(id)
    if (!Number.isInteger(req.vendaId) || req.vendaId <= 0) return res.status(400).json({ mensagem: "id inválido" })
    next()
})

async function carregarVenda(req, res, next) {
    try {
        req.venda = await verDetalhesVenda(req.vendaId)
        if (!req.venda) return res.status(404).json({ mensagem: "venda não encontrada" })
        next()
    } catch (erro) {
        responderErro(res, erro, "erro ao buscar venda")
    }
}

// o total e opcional, serve para confirmar que e o mesmo que a pessoa viu
router.post("/finalizar", avisarDepois("vendas", "stock"), permissao("vendas", "criar"), idempotencia(), async (req, res) => {
    let { cliente_id = null, total } = req.body || {}
    if (cliente_id !== null && (!Number.isInteger(cliente_id) || cliente_id <= 0)) {
        return res.status(400).json({ mensagem: "cliente inválido" })
    }
    try {
        let venda = await finalizarVenda(req.usuario.id, cliente_id, total)
        res.status(201).json({ mensagem: "venda finalizada com sucesso", venda })
    } catch (erro) {
        responderErro(res, erro, "erro ao finalizar a venda")
    }
})

router.get("/", permissao("vendas", "ver"), async (req, res) => {
    let texto = (v) => (typeof v === "string" ? v.trim() : "")
    let filtros = {
        status: texto(req.query.status),
        pesquisa: texto(req.query.pesquisa),
        inicio: texto(req.query.inicio),
        fim: texto(req.query.fim),
        clienteId: Math.floor(Number(req.query.cliente_id)) || null
    }
    if (filtros.status && !["pendente", "paga", "cancelada"].includes(filtros.status)) {
        return res.status(400).json({ mensagem: "estado inválido" })
    }
    if ((filtros.inicio && !dataValida(filtros.inicio)) || (filtros.fim && !dataValida(filtros.fim))) {
        return res.status(400).json({ mensagem: "data inválida" })
    }
    let pagina = Math.max(1, Math.floor(Number(req.query.pagina)) || 1)
    let limite = Math.min(100, Math.max(1, Math.floor(Number(req.query.limite)) || 10))

    try {
        res.status(200).json(await listarVendas(filtros, pagina, limite))
    } catch (erro) {
        responderErro(res, erro, "erro ao listar vendas")
    }
})

router.get("/:id", permissao("vendas", "ver"), carregarVenda, (req, res) => {
    res.status(200).json(req.venda)
})

router.post("/:id/pagar", avisarDepois("vendas", "caixa"), permissao("vendas", "criar"), idempotencia(), async (req, res) => {
    let { pagamentos } = req.body || {}
    if (!Array.isArray(pagamentos) || pagamentos.length === 0 || pagamentos.length > 10) {
        return res.status(400).json({ mensagem: "dados de pagamento inválidos" })
    }
    try {
        let resumo = await processarPagamento(req.vendaId, pagamentos, req.usuario.id)
        res.status(200).json({ mensagem: "pagamento registado com sucesso", resumo })
    } catch (erro) {
        responderErro(res, erro, "erro ao registar o pagamento")
    }
})

router.post("/:id/cancelar", avisarDepois("vendas", "stock"), permissao("vendas", "cancelar"), auditoria("vendas", "cancelar"), async (req, res) => {
    let { motivo } = req.body || {}
    if (typeof motivo !== "string" || motivo.trim() === "" || motivo.length > 255) {
        return res.status(400).json({ mensagem: "escreve o motivo do cancelamento" })
    }
    try {
        let resultado = await cancelarVenda(req.vendaId, req.usuario.id)
        await registarLog(req.usuario.id, "cancelou venda", "vendas", `${resultado.numero_venda}: ${motivo.trim()}`, req.ip, req.get("user-agent"))
        res.status(200).json({ mensagem: "venda cancelada", resultado })
    } catch (erro) {
        responderErro(res, erro, "erro ao cancelar a venda")
    }
})

router.get("/:id/pagamentos", permissao("vendas", "ver"), async (req, res) => {
    try {
        res.status(200).json(await obterPagamentosVenda(req.vendaId))
    } catch (erro) {
        responderErro(res, erro, "erro ao buscar pagamentos")
    }
})

// idioma de quem fez a venda, mesmo que seja outra pessoa a imprimir
const idiomaVenda = async (venda) => (await lerPreferencias(venda.usuario_id)).idioma

router.get("/:id/recibo", permissao("vendas", "ver"), carregarVenda, async (req, res) => {
    try {
        res.status(200).type("text/plain").send(gerarReciboTexto(req.venda, await lerLoja(), await idiomaVenda(req.venda)))
    } catch (erro) {
        responderErro(res, erro, "erro ao gerar o recibo")
    }
})

router.get("/:id/recibo/pdf", permissao("vendas", "ver"), carregarVenda, async (req, res) => {
    try {
        let pdf = await gerarReciboPDF(req.venda, await lerLoja(), await idiomaVenda(req.venda))
        res.setHeader("Content-Type", "application/pdf")
        res.setHeader("Content-Disposition", `attachment; filename=recibo-${req.venda.numero_venda}.pdf`)
        res.status(200).send(pdf)
    } catch (erro) {
        responderErro(res, erro, "erro ao gerar o recibo")
    }
})

module.exports = router
