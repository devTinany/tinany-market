const express = require("express")
const verificarToken = require("../middleware/auth")
const {
    criarEncomenda,
    listarEncomendas,
    verDetalhesEncomenda,
    atualizarEstado,
    cancelarEncomenda,
    encomendasDoCliente,
    estatisticasEncomendas
} = require("../servicos/encomendaService")

const router = express.Router()

router.post("/", verificarToken, async (req, res) => {
    let { cliente_id, observacoes, data_previsao } = req.body

    if (!cliente_id) {
        return res.status(400).json({ mensagem: "cliente_id e obrigatorio" })
    }

    try {
        let encomenda = await criarEncomenda(req.usuario.id, cliente_id, observacoes, data_previsao)
        res.status(201).json({ mensagem: "encomenda criada", encomenda })
    } catch (erro) {
        res.status(400).json({ mensagem: erro.message })
    }
})

router.get("/", verificarToken, async (req, res) => {
    try {
        let filtros = {
            estado: req.query.estado,
            cliente_id: req.query.cliente_id ? Number(req.query.cliente_id) : null,
            limite: Number(req.query.limite) || 50
        }
        let encomendas = await listarEncomendas(filtros)
        res.status(200).json(encomendas)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar encomendas" })
    }
})

router.get("/estatisticas", verificarToken, async (req, res) => {
    try {
        let stats = await estatisticasEncomendas()
        res.status(200).json(stats)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar estatisticas" })
    }
})

router.get("/cliente/:clienteId", verificarToken, async (req, res) => {
    let clienteId = Number(req.params.clienteId)
    if (Number.isNaN(clienteId)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let encomendas = await encomendasDoCliente(clienteId)
        res.status(200).json(encomendas)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar encomendas" })
    }
})

router.get("/:id", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let encomenda = await verDetalhesEncomenda(id)
        if (!encomenda) return res.status(404).json({ mensagem: "encomenda nao encontrada" })
        res.status(200).json(encomenda)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar encomenda" })
    }
})

router.put("/:id/estado", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    let { estado, observacoes } = req.body

    if (Number.isNaN(id) || !estado) {
        return res.status(400).json({ mensagem: "dados invalidos" })
    }

    try {
        let resultado = await atualizarEstado(id, estado, req.usuario.id, observacoes)
        res.status(200).json({ mensagem: "estado atualizado", resultado })
    } catch (erro) {
        res.status(400).json({ mensagem: erro.message })
    }
})

router.post("/:id/cancelar", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    let { motivo } = req.body

    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let resultado = await cancelarEncomenda(id, req.usuario.id, motivo)
        res.status(200).json({ mensagem: "encomenda cancelada", resultado })
    } catch (erro) {
        res.status(400).json({ mensagem: erro.message })
    }
})

module.exports = router
