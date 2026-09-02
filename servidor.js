const express = require("express")
const fs=require("fs")

const app = express()
let dados= fs.readFileSync("produtos.json", "utf8")
let produtos= JSON.parse(dados)

function carregarProdutos(){
    let dados=fs.readFileSync("produtos.json", "utf8")
    let produtos=JSON.parse(dados)
    return produtos
}   
app.use(express.json())
app.get("/produtos", (req,res)=>{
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
    // criar o novo produto| ...req.body=restantes dados vem do req.body
    let produto = { 
        id: novoId,
        ...req.body
    }

    if(req.body.nome!="" && typeof produto.preco === "number" && produto.preco>0 && typeof produto.estoque ==="number" && produto.estoque >=0){
        produtos.push(produto)
        fs.writeFileSync("produtos.json", JSON.stringify(produtos, null, 2))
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
    let produto = produtos.find(produto => produto.id === id)
    if (!produto) {
        return res.status(404).json({
            mensagem: "Produto não encontrado"
        })
    }
    if(req.body.nome!=="" && typeof req.body.preco==="number" && req.body.preco>0  && typeof req.body.estoque==="number" && req.body.estoque>=0){
        
        produto.nome = req.body.nome
        produto.preco = req.body.preco
        produto.estoque = req.body.estoque
        fs.writeFileSync("produtos.json", JSON.stringify(produtos, null, 2))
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
    let produto= produtos.find(produto=>produto.id===id)
    if(!produto){
        return res.status(404).json({
            mensagem:"Produto não encontrado"
        })
    }
    
    produtos=produtos.filter(produto=>produto.id !==id)
    fs.writeFileSync("produtos.json", JSON.stringify(produtos, null, 2))
      res.json({ mensagem: "Produto eliminado com sucesso"})
})
                                


app.listen(3000, () => {
    console.log("Servidor ligado na porta 3000")
})