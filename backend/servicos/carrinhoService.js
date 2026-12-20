const conexao = require("../database/conexao")

// os carrinhos ficam em memoria, um por utilizador
let carrinhos = {}

const arredondar = (valor) => Math.round(valor * 100) / 100

function obterCarrinho(usuarioId) {
    if (!carrinhos[usuarioId]) {
        carrinhos[usuarioId] = { itens: [], subtotal: 0, desconto: 0, total: 0 }
    }
    return carrinhos[usuarioId]
}

function calcularTotais(carrinho) {
    for (let item of carrinho.itens) {
        item.subtotal = arredondar(item.quantidade * item.preco_unitario)
    }
    carrinho.subtotal = arredondar(carrinho.itens.reduce((acc, item) => acc + item.subtotal, 0))
    if (carrinho.itens.length === 0) carrinho.desconto = 0
    carrinho.total = Math.max(0, arredondar(carrinho.subtotal - carrinho.desconto))
}

// o preco ou o stock podem ter mudado desde que o produto entrou no carrinho
async function atualizarPrecos(usuarioId) {
    let carrinho = obterCarrinho(usuarioId)
    if (carrinho.itens.length === 0) return { carrinho, mudou: false }

    let ids = carrinho.itens.map(item => item.produto_id)
    let [produtos] = await conexao.query("select id, nome, preco, estoque, imagem from produtos where id in (?)", [ids])
    let totalAnterior = carrinho.total

    // tira os que foram eliminados da loja
    carrinho.itens = carrinho.itens.filter(item => !ids.includes(item.produto_id) || produtos.some(p => p.id === item.produto_id))
    for (let item of carrinho.itens) {
        let produto = produtos.find(p => p.id === item.produto_id)
        if (!produto) continue
        item.nome = produto.nome
        item.preco_unitario = Number(produto.preco)
        item.estoque = produto.estoque
        item.imagem = produto.imagem
    }
    calcularTotais(carrinho)
    return { carrinho, mudou: carrinho.total !== totalAnterior }
}

function adicionarItem(usuarioId, produto, quantidade = 1) {
    let carrinho = obterCarrinho(usuarioId)
    let item = carrinho.itens.find(item => item.produto_id === produto.id)

    if (!item) {
        item = { produto_id: produto.id, quantidade: 0 }
        carrinho.itens.push(item)
    }
    item.nome = produto.nome
    item.preco_unitario = Number(produto.preco)
    item.estoque = produto.estoque
    item.imagem = produto.imagem
    item.quantidade += quantidade

    calcularTotais(carrinho)
    return carrinho
}

function removerItem(usuarioId, produtoId) {
    let carrinho = obterCarrinho(usuarioId)
    carrinho.itens = carrinho.itens.filter(item => item.produto_id !== produtoId)
    calcularTotais(carrinho)
    return carrinho
}

function atualizarQuantidade(usuarioId, produtoId, novaQuantidade) {
    if (novaQuantidade <= 0) return removerItem(usuarioId, produtoId)

    let carrinho = obterCarrinho(usuarioId)
    let item = carrinho.itens.find(item => item.produto_id === produtoId)
    if (item) item.quantidade = novaQuantidade
    calcularTotais(carrinho)
    return carrinho
}

function aplicarDesconto(usuarioId, desconto) {
    let carrinho = obterCarrinho(usuarioId)
    carrinho.desconto = desconto
    calcularTotais(carrinho)
    return carrinho
}

function limparCarrinho(usuarioId) {
    delete carrinhos[usuarioId]
    return obterCarrinho(usuarioId)
}

module.exports = {
    obterCarrinho,
    atualizarPrecos,
    adicionarItem,
    removerItem,
    atualizarQuantidade,
    aplicarDesconto,
    limparCarrinho
}
