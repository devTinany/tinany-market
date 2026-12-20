let carrinhos = {}

function obterCarrinho(usuarioId) {
    if (!carrinhos[usuarioId]) {
        carrinhos[usuarioId] = {
            itens: [],
            subtotal: 0,
            desconto: 0,
            total: 0
        }
    }
    return carrinhos[usuarioId]
}

function adicionarItem(usuarioId, produto, quantidade = 1) {
    let carrinho = obterCarrinho(usuarioId)
    let itemExistente = carrinho.itens.find(item => item.produto_id === produto.id)
    
    if (itemExistente) {
        itemExistente.quantidade += quantidade
        itemExistente.subtotal = itemExistente.quantidade * itemExistente.preco_unitario
    } else {
        carrinho.itens.push({
            produto_id: produto.id,
            nome: produto.nome,
            preco_unitario: produto.preco,
            quantidade: quantidade,
            subtotal: produto.preco * quantidade
        })
    }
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
    let carrinho = obterCarrinho(usuarioId)
    let item = carrinho.itens.find(item => item.produto_id === produtoId)
    
    if (item) {
        if (novaQuantidade <= 0) {
            return removerItem(usuarioId, produtoId)
        }
        item.quantidade = novaQuantidade
        item.subtotal = item.quantidade * item.preco_unitario
        calcularTotais(carrinho)
    }
    return carrinho
}

function aplicarDesconto(usuarioId, desconto) {
    let carrinho = obterCarrinho(usuarioId)
    carrinho.desconto = desconto
    calcularTotais(carrinho)
    return carrinho
}

function limparCarrinho(usuarioId) {
    carrinhos[usuarioId] = {
        itens: [],
        subtotal: 0,
        desconto: 0,
        total: 0
    }
    return carrinhos[usuarioId]
}

function calcularTotais(carrinho) {
    carrinho.subtotal = carrinho.itens.reduce((acc, item) => acc + item.subtotal, 0)
    carrinho.total = carrinho.subtotal - carrinho.desconto
    
    if (carrinho.total < 0) carrinho.total = 0
}


function obterItens(usuarioId) {
    let carrinho = obterCarrinho(usuarioId)
    return carrinho.itens
}


function obterTotais(usuarioId) {
    let carrinho = obterCarrinho(usuarioId)
    return {
        subtotal: carrinho.subtotal,
        desconto: carrinho.desconto,
        total: carrinho.total,
        quantidadeItens: carrinho.itens.length
    }
}

module.exports = {
    obterCarrinho,
    adicionarItem,
    removerItem,
    atualizarQuantidade,
    aplicarDesconto,
    limparCarrinho,
    obterItens,
    obterTotais
}