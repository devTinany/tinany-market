const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const auditoria = require("../middleware/auditoria")
const { responderErro } = require("../servicos/erros")
const { dataValida } = require("../servicos/validar")
const {
    listarPromocoes,
    listarPromocoesAtivas,
    criarPromocao,
    atualizarPromocao,
    eliminarPromocao,
    togglePromocao
} = require("../servicos/promocaoService")

const router = express.Router()

router.use(verificarToken)

router.param("id", (req, res, next, id) => {
    req.promocaoId = Number(id)
    if (!Number.isInteger(req.promocaoId) || req.promocaoId <= 0) return res.status(400).json({ mensagem: "id inválido" })
    next()
})

const tipos = ["percentual", "fixo", "quantidade", "valor_minimo"]
const idValido = (v) => Number.isInteger(v) && v > 0
const valorValido = (v) => typeof v === "number" && v > 0 && v < 100000000

function validar(req, res, next) {
    let c = req.body || {}
    let erro = (mensagem) => res.status(400).json({ mensagem })
    let nome = typeof c.nome === "string" ? c.nome.trim() : ""
    let descricao = typeof c.descricao === "string" ? c.descricao.trim() : ""

    if (!nome || nome.length > 100) return erro("escreve um nome até 100 caracteres")
    if (descricao.length > 500) return erro("a descrição é demasiado longa")
    if (!tipos.includes(c.tipo)) return erro("tipo de promoção inválido")
    if (!dataValida(c.data_inicio) || !dataValida(c.data_fim)) return erro("data inválida")
    if (c.data_fim < c.data_inicio) return erro("a data de fim é anterior à de início")

    let dados = {
        nome, descricao: descricao || null, tipo: c.tipo, data_inicio: c.data_inicio, data_fim: c.data_fim,
        valor_desconto: 0, produto_id: null, categoria_id: null, quantidade_minima: 1, valor_minimo_compra: 0
    }

    if (c.tipo === "quantidade") {
        if (!idValido(c.quantidade_minima) || c.quantidade_minima > 1000) return erro("quantidade inválida")
        dados.quantidade_minima = c.quantidade_minima
    } else {
        if (!valorValido(c.valor_desconto)) return erro("desconto inválido")
        if (c.tipo === "percentual" && c.valor_desconto > 100) return erro("o desconto não pode passar de 100%")
        dados.valor_desconto = c.valor_desconto
    }

    if (c.tipo === "valor_minimo") {
        if (!valorValido(c.valor_minimo_compra)) return erro("valor mínimo inválido")
        dados.valor_minimo_compra = c.valor_minimo_compra
    } else {
        if (idValido(c.produto_id) === idValido(c.categoria_id)) return erro("escolhe um produto ou uma categoria")
        if (idValido(c.produto_id)) dados.produto_id = c.produto_id
        else dados.categoria_id = c.categoria_id
    }

    req.dados = dados
    next()
}

router.get("/", async (req, res) => {
    try {
        res.status(200).json(await listarPromocoes())
    } catch (erro) {
        responderErro(res, erro, "erro ao listar promoções")
    }
})

router.get("/ativas", async (req, res) => {
    try {
        res.status(200).json(await listarPromocoesAtivas())
    } catch (erro) {
        responderErro(res, erro, "erro ao listar promoções")
    }
})

router.post("/", verificarAdmin, validar, auditoria("promocoes", "criar"), async (req, res) => {
    try {
        res.status(201).json({ mensagem: "promoção criada", promocao: await criarPromocao(req.dados) })
    } catch (erro) {
        responderErro(res, erro, "erro ao criar a promoção")
    }
})

router.put("/:id", verificarAdmin, validar, auditoria("promocoes", "editar"), async (req, res) => {
    try {
        let atualizada = await atualizarPromocao(req.promocaoId, req.dados)
        if (!atualizada) return res.status(404).json({ mensagem: "promoção não encontrada" })
        res.status(200).json({ mensagem: "promoção atualizada" })
    } catch (erro) {
        responderErro(res, erro, "erro ao atualizar a promoção")
    }
})

router.put("/:id/toggle", verificarAdmin, auditoria("promocoes", "editar"), async (req, res) => {
    let { ativa } = req.body || {}
    if (typeof ativa !== "boolean") return res.status(400).json({ mensagem: "dados inválidos" })
    try {
        let atualizada = await togglePromocao(req.promocaoId, ativa)
        if (!atualizada) return res.status(404).json({ mensagem: "promoção não encontrada" })
        res.status(200).json({ mensagem: ativa ? "promoção ligada" : "promoção desligada" })
    } catch (erro) {
        responderErro(res, erro, "erro ao atualizar a promoção")
    }
})

router.delete("/:id", verificarAdmin, auditoria("promocoes", "apagar"), async (req, res) => {
    try {
        let eliminada = await eliminarPromocao(req.promocaoId)
        if (!eliminada) return res.status(404).json({ mensagem: "promoção não encontrada" })
        res.status(200).json({ mensagem: "promoção eliminada" })
    } catch (erro) {
        responderErro(res, erro, "erro ao eliminar a promoção")
    }
})

module.exports = router
