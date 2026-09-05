const { prependOnceListener } = require("cluster")
const fs = require("fs")
const { escape } = require("querystring")

//carregar os produtos do arquivo JSON
function carregarProdutos() {
    let dados = fs.readFileSync("dados/produtos.json", "utf8")
    let produtos = JSON.parse(dados)
    return produtos
}

//salvar os produtos no arq json
function salvarProdutos(produtos) {
    fs.writeFileSync("dados/produtos.json", JSON.stringify(produtos, null, 2))
}

//criar produtos
function criarProduto(nome,preco,estoque){
    let produtos=carregarProdutos()
    let novoId
    if(produtos.length===0){
        novoId =1

    }else{
        let ids= produtos.map(produto=>produto.id)
        let maiorId= Math.max(...ids)
        novoId=maiorId+1
    }

    let produto={
        id: novoId,
        nome:nome,
        preco:preco,
        estoque:estoque
    }
    //add e salvar produto
    produtos.push(produto)
    salvarProdutos(produtos)
    return produto
}

//exportar as f(x) pra q outros arq possam ultiliza-las
module.exports={
    carregarProdutos,
    salvarProdutos,
    criarProduto
}