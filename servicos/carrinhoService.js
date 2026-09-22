// carrinho em memória por utilizador
let carrinhos = {}

// obter carrinho do utilizário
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

// adicionar produto ao carrinho
function adicionarItem(usuarioId, produto, quantidade = 1) {
    let carrinho = obterCarrinho(usuarioId)
    
    // verificar se o produto já está no carrinho
    let itemExistente = carrinho.itens.find(item => item.produto_id === produto.id)
    
    if (itemExistente) {
        // se já existe, aumenta a quantidade
        itemExistente.quantidade += quantidade
        itemExistente.subtotal = itemExistente.quantidade * itemExistente.preco_unitario
    } else {
        // se não existe, adiciona novo item
        carrinho.itens.push({
            produto_id: produto.id,
            nome: produto.nome,
            preco_unitario: produto.preco,
            quantidade: quantidade,
            subtotal: produto.preco * quantidade
        })
    }
    
    // recalcular totais
    calcularTotais(carrinho)
    
    return carrinho
}

// remover produto do carrinho
function removerItem(usuarioId, produtoId) {
    let carrinho = obterCarrinho(usuarioId)
    carrinho.itens = carrinho.itens.filter(item => item.produto_id !== produtoId)
    
    // recalcular totais
    calcularTotais(carrinho)
    
    return carrinho
}

// atualizar quantidade de um produto
function atualizarQuantidade(usuarioId, produtoId, novaQuantidade) {
    let carrinho = obterCarrinho(usuarioId)
    let item = carrinho.itens.find(item => item.produto_id === produtoId)
    
    if (item) {
        if (novaQuantidade <= 0) {
            // se quantidade for 0 ou negativa, remove o item
            return removerItem(usuarioId, produtoId)
        }
        
        item.quantidade = novaQuantidade
        item.subtotal = item.quantidade * item.preco_unitario
        
        // recalcular totais
        calcularTotais(carrinho)
    }
    
    return carrinho
}

// aplicar desconto
function aplicarDesconto(usuarioId, desconto) {
    let carrinho = obterCarrinho(usuarioId)
    carrinho.desconto = desconto
    
    // recalcular total
    calcularTotais(carrinho)
    
    return carrinho
}

// limpar carrinho
function limparCarrinho(usuarioId) {
    carrinhos[usuarioId] = {
        itens: [],
        subtotal: 0,
        desconto: 0,
        total: 0
    }
    return carrinhos[usuarioId]
}

// calcular totais
function calcularTotais(carrinho) {
    carrinho.subtotal = carrinho.itens.reduce((acc, item) => acc + item.subtotal, 0)
    carrinho.total = carrinho.subtotal - carrinho.desconto
    
    // garantir que o total não seja negativo
    if (carrinho.total < 0) carrinho.total = 0
}

// obter todos os itens do carrinho
function obterItens(usuarioId) {
    let carrinho = obterCarrinho(usuarioId)
    return carrinho.itens
}

// obter totais do carrinho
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