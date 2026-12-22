const express = require("express")
const verificarToken = require("../middleware/auth")
const permissao = require("../middleware/permissao")
const idempotencia = require("../middleware/idempotencia")
const auditoria = require("../middleware/auditoria")
const avisarDepois = require("../middleware/avisar")
const { verificarPermissao } = require("../servicos/permissaoService")
const { responderErro } = require("../servicos/erros")
const {
    abrirCaixa,
    fecharCaixa,
    adicionarMovimento,
    listarCaixas,
    verDetalhesCaixa,
    verificarCaixaAberto
} = require("../servicos/caixaService")

const router = express.Router()

router.use(verificarToken)

const dinheiro = (v) => typeof v === "number" && v >= 0 && v < 100000000
const texto = (v) => v === undefined || v === null || (typeof v === "string" && v.length <= 255)

// quem ve relatorios (admin e gerente) ve os caixas de todos
const veTodos = (req) => verificarPermissao(req.usuario.id, "relatorios", "ver")

async function carregarCaixa(req, res, next) {
    let id = Number(req.params.id)
    if (!Number.isInteger(id)) return res.status(400).json({ mensagem: "id inválido" })
    try {
        let caixa = await verDetalhesCaixa(id)
        if (!caixa) return res.status(404).json({ mensagem: "caixa não encontrado" })
        if (caixa.usuario_id !== req.usuario.id && !(await veTodos(req))) {
            return res.status(403).json({ mensagem: "este caixa é de outra pessoa" })
        }
        req.caixa = caixa
        next()
    } catch (erro) {
        responderErro(res, erro, "erro ao buscar caixa")
    }
}

router.post("/abrir", avisarDepois("caixa"), permissao("caixa", "abrir"), auditoria("caixas", "abrir", { motivo: (req) => req.body?.observacoes }), async (req, res) => {
    let { valor_inicial = 0, observacoes } = req.body || {}
    if (!dinheiro(valor_inicial) || !texto(observacoes)) return res.status(400).json({ mensagem: "valor inicial inválido" })

    try {
        let caixa = await abrirCaixa(req.usuario.id, valor_inicial, observacoes)
        res.status(201).json({ mensagem: "caixa aberto com sucesso", caixa })
    } catch (erro) {
        responderErro(res, erro, "erro ao abrir caixa")
    }
})

router.get("/", permissao("caixa", "ver"), async (req, res) => {
    try {
        let usuarioId = (await veTodos(req)) ? null : req.usuario.id
        res.status(200).json(await listarCaixas({ somenteAbertos: req.query.abertos === "true", usuarioId }))
    } catch (erro) {
        responderErro(res, erro, "erro ao listar caixas")
    }
})

router.get("/meu", permissao("caixa", "ver"), async (req, res) => {
    try {
        let caixa = await verificarCaixaAberto(req.usuario.id)
        res.status(200).json(caixa ? await verDetalhesCaixa(caixa.id) : null)
    } catch (erro) {
        responderErro(res, erro, "erro ao buscar caixa")
    }
})

router.get("/:id", permissao("caixa", "ver"), carregarCaixa, (req, res) => {
    res.status(200).json(req.caixa)
})

router.post("/:id/fechar", avisarDepois("caixa"), permissao("caixa", "fechar"), carregarCaixa, auditoria("caixas", "fechar", { motivo: (req) => req.body?.observacoes }), async (req, res) => {
    let { valor_final, observacoes } = req.body || {}
    if (!dinheiro(valor_final) || !texto(observacoes)) return res.status(400).json({ mensagem: "valor contado inválido" })

    try {
        let fechou = await fecharCaixa(req.caixa.id, valor_final, observacoes)
        if (!fechou) return res.status(400).json({ mensagem: "o caixa já está fechado" })
        res.status(200).json({ mensagem: "caixa fechado com sucesso", caixa: await verDetalhesCaixa(req.caixa.id) })
    } catch (erro) {
        responderErro(res, erro, "erro ao fechar caixa")
    }
})

router.post("/:id/movimento", avisarDepois("caixa"), permissao("caixa", "abrir"), carregarCaixa, idempotencia(), auditoria("movimentos_caixa", "criar", { motivo: (req) => req.body?.descricao }), async (req, res) => {
    let { tipo, valor, descricao } = req.body || {}
    if ((tipo !== "entrada" && tipo !== "saida") || !dinheiro(valor) || valor < 0.01 || !texto(descricao)) {
        return res.status(400).json({ mensagem: "dados inválidos" })
    }
    try {
        let movimento = await adicionarMovimento(req.caixa.id, tipo, valor, descricao)
        res.status(201).json({ mensagem: "movimento adicionado", movimento })
    } catch (erro) {
        responderErro(res, erro, "erro ao adicionar movimento")
    }
})

module.exports = router
