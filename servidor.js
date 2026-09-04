const express = require("express")
const fs=require("fs")
const app = express()
let dados=fs.readFileSync("dados/produtos.json", "utf8")
let produtos=JSON.parse(dados)

function carregarProdutos(){
    let dados=fs.readFileSync("dados/produtos.json", "utf8")
    let produtos=JSON.parse(dados)
    return produtos
}   
app.use(express.json())
app.get("/produtos",(req,res)=>{
    produtos=carregarProdutos()
    res.json(produtos)
})

// rota para criar um novo produto
app.post("/produtos", (req, res) => {
    produtos = carregarProdutos()
    let novoId
    if (produtos.length === 0) {
        novoId = 1
    } else {
        let ids = produtos.map(produto => produto.id)
        let maiorId = Math.max(...ids)
        novoId = maiorId + 1
    }
    // criar o novo produto
    let produto = { 
        id: novoId,
        nome: req.body.nome,
        preco: req.body.preco,
        estoque: req.body.estoque
    }
    if(typeof req.body.nome==="string" && req.body.nome.trim()!="" && typeof produto.preco === "number" && produto.preco>0 && typeof produto.estoque ==="number" && produto.estoque >=0){
        produtos.push(produto)
        fs.writeFileSync("dados/produtos.json", JSON.stringify(produtos, null, 2))
        res.json(produto)
    }else{
        res.status(400).json({
            mensagem: "Produto invalido"
        })
    }
})


// rota para atualizar um produto
app.put("/produtos/:id", (req, res) => {
    produtos=carregarProdutos()
    let id = Number(req.params.id)
    if (Number.isNaN(id)) {
    return res.status(400).json({
        mensagem: "ID inválido"
    })
}
    let produto = produtos.find(produto => produto.id === id)
    if (!produto) {
        return res.status(404).json({
            mensagem: "Produto não encontrado"
        })
    }
    if(typeof req.body.nome==="string" && req.body.nome.trim()!=="" && typeof req.body.preco==="number" && req.body.preco>0  && typeof req.body.estoque==="number" && req.body.estoque>=0){
        produto.nome = req.body.nome
        produto.preco = req.body.preco
        produto.estoque = req.body.estoque
        fs.writeFileSync("dados/produtos.json", JSON.stringify(produtos, null, 2))
        res.json(produto)
    }else{
        res.status(400).json({
            mensagem: "Produto invalido"
        })
    }
})


//deletar rota
app.delete("/produtos/:id", (req,res)=>{
    produtos=carregarProdutos()
    let id= Number(req.params.id)
    if (Number.isNaN(id)) {
    return res.status(400).json({
        mensagem: "ID inválido"
    })
}
    let produto= produtos.find(produto=>produto.id===id)
    if(!produto){
        return res.status(404).json({
            mensagem:"Produto não encontrado"
        })
    }
    produtos=produtos.filter(produto=>produto.id !==id)
    fs.writeFileSync("dados/produtos.json", JSON.stringify(produtos, null, 2))
    res.json({ mensagem: "Produto eliminado com sucesso"})
})

app.listen(3000, () => {
    console.log("Servidor ligado na porta 3000")
})