const conexao = require("../database/conexao")
const { listarPromocoesAtivas, aplicarPromocoes } = require("./promocaoService")
const { erroPedido } = require("./erros")

// os carrinhos ficam em memoria, um por utilizador
let carrinhos = {}

const arredondar = (valor) => Math.round(valor * 100) / 100

function obterCarrinho(usuarioId) {
    if (!carrinhos[usuarioId]) {
        carrinhos[usuarioId] = { itens: [], subtotal: 0, desconto_manual: 0, desconto: 0, total: 0 }
    }
    return carrinhos[usuarioId]
}

// pelo id, ou pelo codigo de barras quando vem do leitor
async function buscarProduto(valor, campo = "id") {
    let [produtos] = await conexao.query("select id, nome, preco, estoque, imagem, categoria_id from produtos where ?? = ?", [campo, valor])
    return produtos[0]
}

async function calcularTotais(carrinho) {
    let promocoes = await listarPromocoesAtivas()
    for (let item of carrinho.itens) {
        item.subtotal = arredondar(item.quantidade * item.preco_unitario)
    }
    carrinho.subtotal = arredondar(carrinho.itens.reduce((acc, item) => acc + item.subtotal, 0))
    if (carrinho.itens.length === 0) carrinho.desconto_manual = 0

    let { desconto, compra } = aplicarPromocoes(promocoes, carrinho.itens)
    carrinho.promocao = compra.promocao
    carrinho.desconto = Math.min(carrinho.subtotal, arredondar(desconto + carrinho.desconto_manual))
    carrinho.total = arredondar(carrinho.subtotal - carrinho.desconto)
}

function copiarProduto(item, produto) {
    item.nome = produto.nome
    item.preco_unitario = Number(produto.preco)
    item.estoque = produto.estoque
    item.imagem = produto.imagem
    item.categoria_id = produto.categoria_id
}

// o preco ou o stock podem ter mudado desde que o produto entrou no carrinho
async function atualizarPrecos(usuarioId) {
    let carrinho = obterCarrinho(usuarioId)
    if (carrinho.itens.length === 0) return { carrinho, mudou: false }

    let ids = carrinho.itens.map(item => item.produto_id)
    let [produtos] = await conexao.query("select id, nome, preco, estoque, imagem, categoria_id from produtos where id in (?)", [ids])
    let totalAnterior = carrinho.total

    // tira os que foram eliminados da loja
    carrinho.itens = carrinho.itens.filter(item => !ids.includes(item.produto_id) || produtos.some(p => p.id === item.produto_id))
    for (let item of carrinho.itens) {
        let produto = produtos.find(p => p.id === item.produto_id)
        if (!produto) continue
        copiarProduto(item, produto)
    }
    await calcularTotais(carrinho)
    return { carrinho, mudou: carrinho.total !== totalAnterior }
}

async function adicionarItem(usuarioId, produto, quantidade = 1) {
    let carrinho = obterCarrinho(usuarioId)
    let item = carrinho.itens.find(item => item.produto_id === produto.id)

    if (!item) {
        item = { produto_id: produto.id, quantidade: 0 }
        carrinho.itens.push(item)
    }
    copiarProduto(item, produto)
    item.quantidade += quantidade

    await calcularTotais(carrinho)
    return carrinho
}

async function removerItem(usuarioId, produtoId) {
    let carrinho = obterCarrinho(usuarioId)
    carrinho.itens = carrinho.itens.filter(item => item.produto_id !== produtoId)
    await calcularTotais(carrinho)
    return carrinho
}

async function atualizarQuantidade(usuarioId, produtoId, novaQuantidade) {
    if (novaQuantidade <= 0) return removerItem(usuarioId, produtoId)

    let carrinho = obterCarrinho(usuarioId)
    let item = carrinho.itens.find(item => item.produto_id === produtoId)
    if (item) item.quantidade = novaQuantidade
    await calcularTotais(carrinho)
    return carrinho
}

async function aplicarDesconto(usuarioId, desconto) {
    let carrinho = obterCarrinho(usuarioId)
    carrinho.desconto_manual = desconto
    await calcularTotais(carrinho)
    return carrinho
}

function limparCarrinho(usuarioId) {
    delete carrinhos[usuarioId]
    return obterCarrinho(usuarioId)
}

// grava o carrinho como venda ou encomenda e deixa-o vazio
async function fecharCarrinho(usuarioId, totalVisto, gravar) {
    let carrinho = obterCarrinho(usuarioId)
    if (carrinho.a_fechar) throw erroPedido("a venda já está a ser finalizada", 409)
    carrinho.a_fechar = true

    try {
        let { mudou } = await atualizarPrecos(usuarioId)
        if (carrinho.itens.length === 0) throw erroPedido("o carrinho está vazio")
        if (mudou || (totalVisto !== undefined && totalVisto !== carrinho.total)) {
            throw erroPedido("os preços mudaram, confirma o novo total", 409)
        }
        let resultado = await gravar(carrinho)
        limparCarrinho(usuarioId)
        return resultado
    } finally {
        delete carrinho.a_fechar
    }
}

module.exports = {
    fecharCarrinho,
    obterCarrinho,
    buscarProduto,
    atualizarPrecos,
    adicionarItem,
    removerItem,
    atualizarQuantidade,
    aplicarDesconto,
    limparCarrinho
}
