const fs = require("fs")
function carregarProdutos() {
    let dados = fs.readFileSync("dados/produtos.json", "utf8")
    let produtos = JSON.parse(dados)
    return produtos
}

function salvarProdutos(produtos) {
    fs.writeFileSync("dados/produtos.json", JSON.stringify(produtos, null, 2))
}

module.exports={
    carregarProdutos,
    salvarProdutos
}