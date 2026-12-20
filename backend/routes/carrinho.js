const express = require("express")
const conexao = require("../database/conexao")
const verificarToken = require("../middleware/auth")
const carrinhoService = require("../servicos/carrinhoService")
const { calcularDescontoCarrinho } = require("../servicos/promocaoService")

const router = express.Router()

router.get("/", verificarToken, (req, res) => {
    try { res.status(200).json(carrinhoService.obterCarrinho(req.usuario.id)) } 
    catch (erro) { res.status(500).json({ mensagem: "erro ao obter carrinho" }) }
})

router.post("/adicionar", verificarToken, async (req, res) => {
    let { produto_id, quantidade } = req.body
    if (typeof produto_id !== "number" || produto_id <= 0) return res.status(400).json({ mensagem: "id do produto invalido" })
    quantidade = quantidade || 1
    
    try {
        let [produtos] = await conexao.query("select id, nome, preco, estoque from produtos where id = ?", [produto_id])
        if (produtos.length === 0) return res.status(404).json({ mensagem: "produto nao encontrado" })
        
        let produto = produtos[0]
        let carrinhoAtual = carrinhoService.obterCarrinho(req.usuario.id)
        let itemExistente = carrinhoAtual.itens.find(i => i.produto_id === produto_id)
        let quantidadeNoCarrinho = itemExistente ? itemExistente.quantidade : 0
        
        if (quantidadeNoCarrinho + quantidade > produto.estoque) {
            return res.status(400).json({ mensagem: `estoque insuficiente. disponivel: ${produto.estoque}` })
        }
        
        let carrinho = carrinhoService.adicionarItem(req.usuario.id, produto, quantidade)
        res.status(200).json({ mensagem: "produto adicionado ao carrinho", carrinho })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao adicionar produto" })
    }
})

router.delete("/remover/:produtoId", verificarToken, (req, res) => {
    let produtoId = Number(req.params.produtoId)
    if (Number.isNaN(produtoId)) return res.status(400).json({ mensagem: "id do produto invalido" })
    try {
        res.status(200).json({ mensagem: "produto removido", carrinho: carrinhoService.removerItem(req.usuario.id, produtoId) })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao remover produto" }) }
})

router.put("/atualizar", verificarToken, (req, res) => {
    let { produto_id, quantidade } = req.body
    if (typeof produto_id !== "number" || typeof quantidade !== "number") return res.status(400).json({ mensagem: "dados invalidos" })
    try {
        res.status(200).json({ mensagem: "quantidade atualizada", carrinho: carrinhoService.atualizarQuantidade(req.usuario.id, produto_id, quantidade) })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao atualizar quantidade" }) }
})

router.post("/desconto", verificarToken, (req, res) => {
    let { desconto } = req.body
    if (typeof desconto !== "number" || desconto < 0) return res.status(400).json({ mensagem: "desconto invalido" })
    try {
        res.status(200).json({ mensagem: "desconto aplicado", carrinho: carrinhoService.aplicarDesconto(req.usuario.id, desconto) })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao aplicar desconto" }) }
})

router.delete("/limpar", verificarToken, (req, res) => {
    try {
        res.status(200).json({ mensagem: "carrinho limpo", carrinho: carrinhoService.limparCarrinho(req.usuario.id) })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao limpar carrinho" }) }
})

router.post("/calcular-desconto", verificarToken, async (req, res) => {
    try {
        let carrinho = carrinhoService.obterCarrinho(req.usuario.id)
        let resultado = await calcularDescontoCarrinho(carrinho.itens, carrinho.subtotal)
        
        res.status(200).json(resultado)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao calcular desconto" })
    }
})

module.exports = router
