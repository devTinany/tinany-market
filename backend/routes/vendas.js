const express = require("express")
const verificarToken = require("../middleware/auth")
const carrinhoService = require("../servicos/carrinhoService")
const { processarPagamento, obterPagamentosVenda } = require("../servicos/pagamentoService")
const { buscarDadosVenda, gerarReciboTexto, gerarReciboPDF } = require("../servicos/reciboService")
const { finalizarVenda, listarVendasRecentes, verDetalhesVenda } = require("../servicos/vendaService")

const router = express.Router()

router.post("/finalizar", verificarToken, async (req, res) => {
    const { cliente_id, forma_pagamento } = req.body
    try {
        const carrinho = carrinhoService.obterCarrinho(req.usuario.id)
        if (carrinho.itens.length === 0) return res.status(400).json({ mensagem: "o carrinho esta vazio" })

        const resultado = await finalizarVenda(req.usuario.id, cliente_id, forma_pagamento, carrinho.itens, carrinho.total)
        res.status(201).json({ mensagem: "venda finalizada com sucesso!", venda: resultado })
    } catch (erro) {
        res.status(400).json({ mensagem: erro.message || "erro ao processar venda" })
    }
})

router.get("/", verificarToken, async (req, res) => {
    try {
        res.status(200).json(await listarVendasRecentes(20))
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar vendas" })
    }
})

router.get("/:id", verificarToken, async (req, res) => {
    const id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    try {
        const detalhes = await verDetalhesVenda(id)
        if (!detalhes) return res.status(404).json({ mensagem: "venda nao encontrada" })
        res.status(200).json(detalhes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar detalhes da venda" })
    }
})

router.post("/:id/pagar", verificarToken, async (req, res) => {
    let vendaId = Number(req.params.id)
    let { pagamentos, caixa_id } = req.body

    if (Number.isNaN(vendaId) || !Array.isArray(pagamentos) || pagamentos.length === 0) {
        return res.status(400).json({ mensagem: "dados de pagamento invalidos" })
    }

    try {
        let resultado = await processarPagamento(vendaId, pagamentos, caixa_id || null)
        res.status(200).json({
            mensagem: "pagamento processado com sucesso!",
            resumo: resultado
        })
    } catch (erro) {
        res.status(400).json({ mensagem: erro.message })
    }
})

router.get("/:id/pagamentos", verificarToken, async (req, res) => {
    let vendaId = Number(req.params.id)
    if (Number.isNaN(vendaId)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let pagamentos = await obterPagamentosVenda(vendaId)
        res.status(200).json(pagamentos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar pagamentos" })
    }
})

router.get("/:id/recibo", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let dados = await buscarDadosVenda(id)
        if (!dados) return res.status(404).json({ mensagem: "venda nao encontrada" })

        let recibo = gerarReciboTexto(dados)
        res.status(200).type("text/plain").send(recibo)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar recibo" })
    }
})

router.get("/:id/recibo/pdf", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let dados = await buscarDadosVenda(id)
        if (!dados) return res.status(404).json({ mensagem: "venda nao encontrada" })

        let pdfBuffer = await gerarReciboPDF(dados)
        
        res.setHeader("Content-Type", "application/pdf")
        res.setHeader("Content-Disposition", `attachment; filename=recibo-${dados.numero_venda}.pdf`)
        res.status(200).send(pdfBuffer)
    } catch (erro) {
        console.error("erro ao gerar pdf:", erro)
        res.status(500).json({ mensagem: "erro ao gerar recibo pdf" })
    }
})

module.exports = router
