const express = require("express")
const conexao = require("../database/conexao")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const carrinhoService = require("../servicos/carrinhoService")
const { responderErro } = require("../servicos/erros")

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

// pelo id, ou pelo codigo de barras quando vem do leitor
async function buscarProduto(valor, campo = "id") {
    let [produtos] = await conexao.query("select id, nome, preco, estoque, imagem, categoria_id from produtos where ?? = ?", [campo, valor])
    return produtos[0]
}

router.get("/", async (req, res) => {
    try {
        let { carrinho } = await carrinhoService.atualizarPrecos(req.usuario.id)
        res.status(200).json(carrinho)
    } catch (erro) {
        responderErro(res, erro, "erro ao obter carrinho")
    }
})

router.post("/adicionar", async (req, res) => {
    let { produto_id, codigo_barras, quantidade = 1 } = req.body || {}
    let comCodigo = typeof codigo_barras === "string" && codigo_barras.length > 0 && codigo_barras.length <= 30
    if (!comCodigo && !idValido(produto_id)) return res.status(400).json({ mensagem: "id do produto inválido" })
    if (!idValido(quantidade)) return res.status(400).json({ mensagem: "quantidade inválida" })

    try {
        let produto = comCodigo ? await buscarProduto(codigo_barras, "codigo_barras") : await buscarProduto(produto_id)
        if (!produto) return res.status(404).json({ mensagem: comCodigo ? `nenhum produto com o código ${codigo_barras}` : "produto não encontrado" })

        let item = carrinhoService.obterCarrinho(req.usuario.id).itens.find(i => i.produto_id === produto.id)
        if ((item?.quantidade || 0) + quantidade > produto.estoque) {
            return res.status(400).json({ mensagem: `${comCodigo ? produto.nome + ": " : ""}stock insuficiente, disponível: ${produto.estoque}` })
        }

        let carrinho = await carrinhoService.adicionarItem(req.usuario.id, produto, quantidade)
        res.status(200).json({ mensagem: "produto adicionado ao carrinho", nome: produto.nome, carrinho })
    } catch (erro) {
        responderErro(res, erro, "erro ao adicionar produto")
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
        let carrinho = await carrinhoService.atualizarQuantidade(req.usuario.id, produto_id, quantidade)
        res.status(200).json({ mensagem: "quantidade atualizada", carrinho })
    } catch (erro) {
        responderErro(res, erro, "erro ao atualizar quantidade")
    }
})

router.delete("/remover/:produtoId", async (req, res) => {
    let produtoId = Number(req.params.produtoId)
    if (!idValido(produtoId)) return res.status(400).json({ mensagem: "id do produto inválido" })
    try {
        res.status(200).json({ mensagem: "produto removido", carrinho: await carrinhoService.removerItem(req.usuario.id, produtoId) })
    } catch (erro) {
        responderErro(res, erro, "erro ao remover produto")
    }
})

router.delete("/limpar", (req, res) => {
    res.status(200).json({ mensagem: "carrinho limpo", carrinho: carrinhoService.limparCarrinho(req.usuario.id) })
})

router.post("/desconto", verificarAdmin, async (req, res) => {
    let { desconto } = req.body || {}
    let { subtotal } = carrinhoService.obterCarrinho(req.usuario.id)
    if (typeof desconto !== "number" || !(desconto >= 0) || desconto > subtotal) {
        return res.status(400).json({ mensagem: "desconto inválido" })
    }
    try {
        res.status(200).json({ mensagem: "desconto aplicado", carrinho: await carrinhoService.aplicarDesconto(req.usuario.id, desconto) })
    } catch (erro) {
        responderErro(res, erro, "erro ao aplicar o desconto")
    }
})

module.exports = router
