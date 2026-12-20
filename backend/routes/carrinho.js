const express = require("express")
const conexao = require("../database/conexao")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const carrinhoService = require("../servicos/carrinhoService")
const { calcularDescontoCarrinho } = require("../servicos/promocaoService")

const router = express.Router()

router.use(verificarToken)

// enquanto a venda esta a ser gravada nao se mexe no carrinho
router.use((req, res, next) => {
    if (req.method !== "GET" && carrinhoService.obterCarrinho(req.usuario.id).a_fechar) {
        return res.status(409).json({ mensagem: "a venda está a ser finalizada" })
    }
    next()
})

const idValido = (id) => Number.isInteger(id) && id > 0

async function buscarProduto(id) {
    let [produtos] = await conexao.query("select id, nome, preco, estoque, imagem from produtos where id = ?", [id])
    return produtos[0]
}

router.get("/", async (req, res) => {
    try {
        let { carrinho } = await carrinhoService.atualizarPrecos(req.usuario.id)
        res.status(200).json(carrinho)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao obter carrinho" })
    }
})

router.post("/adicionar", async (req, res) => {
    let { produto_id, quantidade = 1 } = req.body || {}
    if (!idValido(produto_id)) return res.status(400).json({ mensagem: "id do produto inválido" })
    if (!idValido(quantidade)) return res.status(400).json({ mensagem: "quantidade inválida" })

    try {
        let produto = await buscarProduto(produto_id)
        if (!produto) return res.status(404).json({ mensagem: "produto não encontrado" })

        let item = carrinhoService.obterCarrinho(req.usuario.id).itens.find(i => i.produto_id === produto_id)
        if ((item?.quantidade || 0) + quantidade > produto.estoque) {
            return res.status(400).json({ mensagem: `stock insuficiente, disponível: ${produto.estoque}` })
        }

        let carrinho = carrinhoService.adicionarItem(req.usuario.id, produto, quantidade)
        res.status(200).json({ mensagem: "produto adicionado ao carrinho", carrinho })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao adicionar produto" })
    }
})

router.put("/atualizar", async (req, res) => {
    let { produto_id, quantidade } = req.body || {}
    if (!idValido(produto_id) || !Number.isInteger(quantidade) || quantidade < 0) {
        return res.status(400).json({ mensagem: "dados inválidos" })
    }
    try {
        if (quantidade > 0) {
            let produto = await buscarProduto(produto_id)
            if (!produto) return res.status(404).json({ mensagem: "produto não encontrado" })
            if (quantidade > produto.estoque) {
                return res.status(400).json({ mensagem: `stock insuficiente, disponível: ${produto.estoque}` })
            }
        }
        let carrinho = carrinhoService.atualizarQuantidade(req.usuario.id, produto_id, quantidade)
        res.status(200).json({ mensagem: "quantidade atualizada", carrinho })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar quantidade" })
    }
})

router.delete("/remover/:produtoId", (req, res) => {
    let produtoId = Number(req.params.produtoId)
    if (!idValido(produtoId)) return res.status(400).json({ mensagem: "id do produto inválido" })
    res.status(200).json({ mensagem: "produto removido", carrinho: carrinhoService.removerItem(req.usuario.id, produtoId) })
})

router.delete("/limpar", (req, res) => {
    res.status(200).json({ mensagem: "carrinho limpo", carrinho: carrinhoService.limparCarrinho(req.usuario.id) })
})

router.post("/desconto", verificarAdmin, (req, res) => {
    let { desconto } = req.body || {}
    let { subtotal } = carrinhoService.obterCarrinho(req.usuario.id)
    if (typeof desconto !== "number" || !(desconto >= 0) || desconto > subtotal) {
        return res.status(400).json({ mensagem: "desconto inválido" })
    }
    res.status(200).json({ mensagem: "desconto aplicado", carrinho: carrinhoService.aplicarDesconto(req.usuario.id, desconto) })
})

router.post("/calcular-desconto", async (req, res) => {
    try {
        let carrinho = carrinhoService.obterCarrinho(req.usuario.id)
        res.status(200).json(await calcularDescontoCarrinho(carrinho.itens, carrinho.subtotal))
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao calcular desconto" })
    }
})

module.exports = router
