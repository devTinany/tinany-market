const {carregarProdutos,salvarProdutos,criarProduto,alterarProduto,eliminarProduto} = require("./servicos/produtoService")

const express = require("express")
const app = express()
let produtos = []
app.use(express.json())

// rota para listar produtos
app.get("/produtos", async(req, res) => {
    produtos = await carregarProdutos()
    res.json(produtos)
})

// rota para criar um novo produto
app.post("/produtos", async (req, res) => {
    if (typeof req.body.nome === "string" && req.body.nome.trim() !== "" && typeof req.body.preco === "number" && req.body.preco > 0 && typeof req.body.estoque === "number" &&  req.body.estoque >= 0){
        let produto = await criarProduto(
        req.body.nome.trim(),
        req.body.preco,
        req.body.estoque
    )
    res.status(201).json(produto)
    } else {
        
        res.status(400).json({
        mensagem: "Produto invalido"
    })
}
})

// rota para atualizar um produto
app.put("/produtos/:id", async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) {
        return res.status(400).json({
            mensagem: "ID inválido"
        })
    }

    if (typeof req.body.nome === "string" && req.body.nome.trim() !== "" && typeof req.body.preco === "number" && req.body.preco > 0 && typeof req.body.estoque === "number" && req.body.estoque >= 0) {

        let produto = await alterarProduto(
            id,
            req.body.nome.trim(),
            req.body.preco,
            req.body.estoque
        )
        if (!produto) {
            return res.status(404).json({
                mensagem: "Produto não encontrado"
            })
        }
        res.json(produto)
    
    }else{
        res.status(400).json({
            mensagem: "Produto invalido"
        })
    }
})

// rota para deletar um produto
app.delete("/produtos/:id", async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) {
        return res.status(400).json({
            mensagem: "ID inválido"
        })
    }

    let produto = await eliminarProduto(id)
    if (!produto) {
        return res.status(404).json({
            mensagem: "Produto não encontrado"
        })
    }

    res.json({
        mensagem: "Produto eliminado com sucesso"
    })

})

app.listen(3000, () => {
    console.log("Servidor ligado na porta 3000")
})