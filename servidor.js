//importando os arqs do produtoservice
const {carregarProdutos,criarProduto,alterarProduto,eliminarProduto} = require("./servicos/produtoService")

//importacao  do usaurioservice
const{loginUsuario, criarUsuario, listarUsuarios,alterarUsuario, eliminarUsuario}=require("./servicos/usuarioService")

//criar e verificar tokens JWT
const jwt=require("jsonwebtoken")
const verificarToken = require("./middleware/auth")
const verificarAdmin = require("./middleware/admin")

const express = require("express")
const app = express()
let produtos = []
app.use(express.json())

// rota para listar produtos
app.get("/produtos", verificarToken, async (req, res)=>{

    try {
        produtos = await carregarProdutos()
        res.status(200).json(produtos)

    }catch (erro){
        res.status(500).json({
            mensagem: "Erro ao listar produtos"
        })
    }
})

app.get("/usuarios", verificarToken, verificarAdmin, async (req, res)=>{

    try {
        let usuarios = await listarUsuarios()

        res.status(200).json(usuarios)

    } catch (erro) {
        res.status(500).json({
            mensagem: "Erro ao listar utilizadores"
        })
    }
})

// rota para criar um novo produto
app.post("/produtos",verificarToken,verificarAdmin, async (req, res) => {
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
app.put("/usuarios/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)

    if (Number.isNaN(id)) {
        return res.status(400).json({
            mensagem: "ID inválido"
        })
    }

    let { nome, email, senha, tipo } = req.body

    if (
        typeof nome !== "string" ||
        nome.trim() === "" ||
        typeof email !== "string" ||
        email.trim() === "" ||
        typeof senha !== "string" ||
        senha.length < 6 ||
        (tipo !== "admin" && tipo !== "funcionario")
    ) {
        return res.status(400).json({
            mensagem: "Dados do utilizador inválidos"
        })
    }

    try {
        let usuario = await alterarUsuario(
            id,
            nome.trim(),
            email.trim(),
            senha,
            tipo
        )

        if (usuario === null) {
            return res.status(404).json({
                mensagem: "Utilizador não encontrado"
            })
        }

        res.status(200).json(usuario)

    } catch (erro) {
        console.log(erro)
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                mensagem: "Email já cadastrado"
            })
        }

        return res.status(500).json({
            mensagem: "Erro ao alterar utilizador"
        })
    }
})

//eliminar usuario
app.delete("/usuarios/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)

    if (Number.isNaN(id)) {
        return res.status(400).json({
            mensagem: "ID inválido"
        })
    }

    if (id === req.usuario.id) {
    return res.status(400).json({
        mensagem: "Não é possível eliminar o próprio utilizador"
        })
    }

    try {
        let resultado = await eliminarUsuario(id)

        if (resultado === null) {
            return res.status(404).json({
                mensagem: "Utilizador não encontrado"
            })
        }

        res.status(200).json({
            mensagem: "Utilizador eliminado com sucesso"
        })

    } catch (erro) {
        return res.status(500).json({
            mensagem: "Erro ao eliminar utilizador"
        })
    }
})
// rota para deletar um produto
app.delete("/produtos/:id",verificarToken,verificarAdmin, async (req, res) => {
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

//rota para login
app.post("/login", async (req, res) => { 
    let { email, senha } = req.body 
    if (!email || !senha) { 
        return res.status(400).json({ 
            mensagem: "Email e senha são obrigatórios" 
        }) 
    } 

    let usuario = await loginUsuario(email, senha) 
    if (!usuario) { 
        return res.status(401).json({ 
            mensagem: "Email ou senha incorretos" 
        }) 
    }

    let token= jwt.sign(
        {  
            id:usuario.id,
            email:usuario.email,
            tipo: usuario.tipo
        },
        process.env.JWT_SECRET,
        {
            expiresIn:"1h"
        }
    )
    
     res.json({
        usuario:usuario,
        token:token
    }) 
    })
// criar utilizador
app.post("/usuarios", verificarToken, verificarAdmin, async (req, res) => {
    let { nome, email, senha } = req.body
    if (typeof nome !== "string" ||
    nome.trim() === "" ||
    typeof email !== "string" ||
    email.trim() === "" ||
    typeof senha !== "string" ||
    senha.length < 6
    ){
    return res.status(400).json({
        mensagem: "Dados do utilizador inválidos"
    })
    }

    try{

    let usuario = await criarUsuario(nome.trim(), email.trim(), senha)
    res.status(201).json(usuario)

    }catch (erro){
        if (erro.code==="ER_DUP_ENTRY"){
            return res.status(409).json({
                mensagem:"Email já cadastro"
            })
        }

    return res.status(500).json({
        mensagem: "Erro ao criar utilizador"
    })
    }

})

app.listen(3000, () => {
    console.log("Servidor ligado na porta 3000")
})