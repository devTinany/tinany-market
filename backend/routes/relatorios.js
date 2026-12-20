const express = require("express")
const verificarToken = require("../middleware/auth")
const {
    dashboardGeral,
    vendasPorPeriodo,
    produtosMaisVendidos,
    clientesTop,
    metodosPagamento,
    resumoMensal,
    produtosEstoqueBaixoRelatorio,
    produtosSemEstoqueRelatorio,
    vendasPorCategoria
} = require("../servicos/relatorioService")

const router = express.Router()

router.get("/dashboard", verificarToken, async (req, res) => {
    try {
        let dashboard = await dashboardGeral()
        res.status(200).json(dashboard)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar dashboard" })
    }
})

router.get("/vendas/periodo", verificarToken, async (req, res) => {
    let { inicio, fim } = req.query
    
    if (!inicio || !fim) {
        return res.status(400).json({ mensagem: "datas de inicio e fim sao obrigatorias" })
    }
    
    try {
        let vendas = await vendasPorPeriodo(inicio, fim)
        res.status(200).json(vendas)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

router.get("/produtos/mais-vendidos", verificarToken, async (req, res) => {
    let limite = Number(req.query.limite) || 10
    
    try {
        let produtos = await produtosMaisVendidos(limite)
        res.status(200).json(produtos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

router.get("/clientes/top", verificarToken, async (req, res) => {
    let limite = Number(req.query.limite) || 10
    
    try {
        let clientes = await clientesTop(limite)
        res.status(200).json(clientes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

router.get("/pagamentos/metodos", verificarToken, async (req, res) => {
    try {
        let metodos = await metodosPagamento()
        res.status(200).json(metodos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

router.get("/vendas/resumo-mensal", verificarToken, async (req, res) => {
    try {
        let resumo = await resumoMensal()
        res.status(200).json(resumo)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

router.get("/estoque/baixo", verificarToken, async (req, res) => {
    try {
        let produtos = await produtosEstoqueBaixoRelatorio()
        res.status(200).json(produtos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

router.get("/estoque/zerado", verificarToken, async (req, res) => {
    try {
        let produtos = await produtosSemEstoqueRelatorio()
        res.status(200).json(produtos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

router.get("/vendas/categoria", verificarToken, async (req, res) => {
    try {
        let categorias = await vendasPorCategoria()
        res.status(200).json(categorias)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

module.exports = router
