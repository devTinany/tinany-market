const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const {
    carregarProdutos,
    criarProduto,
    alterarProduto,
    eliminarProduto,
    entradaEstoque,
    saidaEstoque,
    ajusteEstoque,
    definirEstoqueMinimo,
    produtosSemEstoque,
    produtosEstoqueBaixo,
    pesquisarProdutos,
    contarProdutos,
    listarHistorico
} = require("../servicos/produtoService")

const router = express.Router()

router.get("/", verificarToken, async (req, res) => {
    try {
        let produtos = await carregarProdutos()
        res.status(200).json(produtos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar produtos" })
    }
})

router.post("/", verificarToken, verificarAdmin, async (req, res) => {
    let { nome, preco, estoque, estoque_minimo, categoria_id, fornecedor_id } = req.body
    
    if (typeof nome !== "string" || nome.trim() === "" || typeof preco !== "number" || preco <= 0 || typeof estoque !== "number" || estoque < 0) {
        return res.status(400).json({ mensagem: "dados do produto invalidos" })
    }

    try {
        let produto = await criarProduto(nome.trim(), preco, estoque, estoque_minimo || 5, categoria_id || null, fornecedor_id || null)
        res.status(201).json({ mensagem: "produto criado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao criar produto" })
    }
})

router.put("/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    let { nome, preco, estoque, estoque_minimo, categoria_id, fornecedor_id } = req.body
    if (typeof nome !== "string" || nome.trim() === "" || typeof preco !== "number" || preco <= 0 || typeof estoque !== "number" || estoque < 0) {
        return res.status(400).json({ mensagem: "dados do produto invalidos" })
    }

    try {
        let produto = await alterarProduto(id, nome.trim(), preco, estoque, estoque_minimo, categoria_id, fornecedor_id)
        if (produto === null) return res.status(404).json({ mensagem: "produto nao encontrado" })
        res.status(200).json({ mensagem: "produto atualizado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao alterar produto" })
    }
})

router.delete("/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let eliminado = await eliminarProduto(id)
        if (!eliminado) return res.status(404).json({ mensagem: "produto nao encontrado" })
        res.json({ mensagem: "produto eliminado com sucesso" })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao eliminar produto" })
    }
})

router.get("/pesquisar", verificarToken, async (req, res) => {
    try {
        let filtros = {
            nome: req.query.nome, preco_min: req.query.preco_min, preco_max: req.query.preco_max,
            estoque_min: req.query.estoque_min, estoque_max: req.query.estoque_max,
            ordenar: req.query.ordenar, pagina: req.query.pagina, limite: req.query.limite
        }
        let produtos = await pesquisarProdutos(filtros)
        let total = await contarProdutos(filtros)
        let pagina = Number(filtros.pagina) || 1
        let limite = Number(filtros.limite) || 10

        res.status(200).json({ produtos, total, pagina, limite, totalPaginas: Math.ceil(total / limite) })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao pesquisar produtos" })
    }
})

router.get("/sem-estoque", verificarToken, async (req, res) => {
    try {
        res.status(200).json(await produtosSemEstoque())
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar produtos sem estoque" })
    }
})

router.get("/estoque-baixo", verificarToken, async (req, res) => {
    try {
        res.status(200).json(await produtosEstoqueBaixo())
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar produtos com estoque baixo" })
    }
})

router.put("/:id/estoque-minimo", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { estoqueMinimo } = req.body
    if (Number.isNaN(id) || typeof estoqueMinimo !== "number" || estoqueMinimo < 0) {
        return res.status(400).json({ mensagem: "dados invalidos" })
    }
    try {
        let produto = await definirEstoqueMinimo(id, estoqueMinimo)
        if (produto === null) return res.status(404).json({ mensagem: "produto nao encontrado" })
        res.status(200).json({ mensagem: "estoque minimo atualizado", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar estoque minimo" })
    }
})

router.post("/:id/entrada", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidade, motivo } = req.body
    if (Number.isNaN(id) || typeof quantidade !== "number" || quantidade <= 0) return res.status(400).json({ mensagem: "dados invalidos" })

    try {
        let produto = await entradaEstoque(id, quantidade, motivo, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "produto nao encontrado" })
        res.status(200).json({ mensagem: "estoque atualizado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar estoque" })
    }
})

router.post("/:id/saida", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidade, motivo } = req.body
    if (Number.isNaN(id) || typeof quantidade !== "number" || quantidade <= 0) return res.status(400).json({ mensagem: "dados invalidos" })

    try {
        let produto = await saidaEstoque(id, quantidade, motivo, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "produto nao encontrado ou estoque insuficiente" })
        res.status(200).json({ mensagem: "estoque atualizado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar estoque" })
    }
})

router.post("/:id/ajuste", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidadeFinal, motivo } = req.body
    if (Number.isNaN(id) || typeof quantidadeFinal !== "number" || quantidadeFinal < 0) return res.status(400).json({ mensagem: "dados invalidos" })

    try {
        let produto = await ajusteEstoque(id, quantidadeFinal, motivo, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "produto nao encontrado" })
        res.status(200).json({ mensagem: "estoque ajustado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao ajustar estoque" })
    }
})

router.get("/:id/historico", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    try {
        res.status(200).json(await listarHistorico(id))
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar historico" })
    }
})

module.exports = router
