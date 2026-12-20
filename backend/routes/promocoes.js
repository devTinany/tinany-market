const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const {
    listarPromocoes,
    listarPromocoesAtivas,
    criarPromocao,
    atualizarPromocao,
    eliminarPromocao,
    togglePromocao
} = require("../servicos/promocaoService")

const router = express.Router()

router.get("/", verificarToken, async (req, res) => {
    try {
        let promocoes = await listarPromocoes()
        res.status(200).json(promocoes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar promocoes" })
    }
})

router.get("/ativas", verificarToken, async (req, res) => {
    try {
        let promocoes = await listarPromocoesAtivas()
        res.status(200).json(promocoes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar promocoes" })
    }
})

router.post("/", verificarToken, verificarAdmin, async (req, res) => {
    let dados = req.body
    
    if (!dados.nome || !dados.tipo || !dados.valor_desconto || !dados.data_inicio || !dados.data_fim) {
        return res.status(400).json({ mensagem: "dados obrigatorios faltando" })
    }

    try {
        let promocao = await criarPromocao(dados)
        res.status(201).json({ mensagem: "promocao criada", promocao })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao criar promocao" })
    }
})

router.put("/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let atualizado = await atualizarPromocao(id, req.body)
        if (!atualizado) return res.status(404).json({ mensagem: "promocao nao encontrada" })
        res.status(200).json({ mensagem: "promocao atualizada" })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar promocao" })
    }
})

router.delete("/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let eliminado = await eliminarPromocao(id)
        if (!eliminado) return res.status(404).json({ mensagem: "promocao nao encontrada" })
        res.status(200).json({ mensagem: "promocao eliminada" })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao eliminar promocao" })
    }
})

router.put("/:id/toggle", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { ativa } = req.body

    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let atualizado = await togglePromocao(id, ativa)
        if (!atualizado) return res.status(404).json({ mensagem: "promocao nao encontrada" })
        res.status(200).json({ mensagem: `promocao ${ativa ? 'ativada' : 'desativada'}` })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar promocao" })
    }
})

module.exports = router
