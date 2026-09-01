const express = require("express")
const fs=require("fs")

const app = express()
let dados= fs.readFileSync("produtos.json", "utf8")
let produtos= JSON.parse(dados)

app.use(express.json())
app.get("/produtos", (req,res)=>{
   
    res.json(produtos)
    
})

// rota para criar um novo produto
app.post("/produtos", (req, res) => {
    let novoId
    // não existe nenhum produto
    if (produtos.length === 0) {
        novoId = 1
    } else {
        let ids = produtos.map(produto => produto.id)
        let maiorId = Math.max(...ids)
        novoId = maiorId + 1
    }
    // criar o novo produto| ...req.body~=restantes dados vem do req.body
    let produto = { 
        id: novoId,
        ...req.body
    }
    produtos.push(produto)
    fs.writeFileSync(
        "produtos.json",
        JSON.stringify(produtos, null, 2)
    )
    res.json(produto)
})

// rota para encontrar um produto pelo ID
app.put("/produtos/:id", (req, res) => {

    // pega no ID que veio da url e transforma em numero
    let id = Number(req.params.id)
    let produto = produtos.find(produto => produto.id === id)
    console.log(produto)
    res.json(produto)
})

app.listen(3000, () => {
    console.log("Servidor ligado na porta 3000")
})