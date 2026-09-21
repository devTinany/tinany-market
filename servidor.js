//importando os arqs do produtoservice
const {
    carregarProdutos,
    criarProduto,
    alterarProduto,
    eliminarProduto,
    entradaEstoque,          
    saidaEstoque,            
    ajusteEstoque,           
    definirEstoqueMinimo,
    produtosSemEstoque,
    produtosEstoqueBaixo,
    pesquisarProdutos,
    contarProdutos,
    listarHistorico,         
    listarTodoHistorico      
} = require("./servicos/produtoService")

//importacao  do usaurioservice
const{loginUsuario, criarUsuario, listarUsuarios,alterarUsuario, eliminarUsuario}=require("./servicos/usuarioService")

const {
    listarCategorias,
    criarCategoria,
    alterarCategoria,
    eliminarCategoria,
    contarProdutosPorCategoria
} = require("./servicos/categoriaservice")

const { listarFornecedores, criarFornecedor, alterarFornecedor, eliminarFornecedor } = require("./servicos/fornecedorService")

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

// rota para entrada de estoque
app.post("/produtos/:id/entrada", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidade, motivo } = req.body

    if (Number.isNaN(id) || typeof quantidade !== "number" || quantidade <= 0) {
        return res.status(400).json({ mensagem: "Dados inválidos" })
    }

    try {
        let produto = await entradaEstoque(id, quantidade, motivo, req.usuario.id)

        if (produto === null) {
            return res.status(404).json({ mensagem: "Produto não encontrado" })
        }

        res.status(200).json({
            mensagem: "Estoque atualizado com sucesso",
            produto: produto
        })
    } catch (erro) {
        console.error(erro)
        res.status(500).json({ mensagem: "Erro ao atualizar estoque" })
    }
})

// rota para saída de estoque
app.post("/produtos/:id/saida", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidade, motivo } = req.body

    if (Number.isNaN(id) || typeof quantidade !== "number" || quantidade <= 0) {
        return res.status(400).json({ mensagem: "Dados inválidos" })
    }

    try {
        let produto = await saidaEstoque(id, quantidade, motivo, req.usuario.id)

        if (produto === null) {
            return res.status(404).json({ mensagem: "Produto não encontrado ou estoque insuficiente" })
        }

        res.status(200).json({
            mensagem: "Estoque atualizado com sucesso",
            produto: produto
        })
    } catch (erro) {
        console.error(erro)
        res.status(500).json({ mensagem: "Erro ao atualizar estoque" })
    }
})

// rota para ajuste de estoque
app.post("/produtos/:id/ajuste", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidadeFinal, motivo } = req.body

    if (Number.isNaN(id) || typeof quantidadeFinal !== "number" || quantidadeFinal < 0) {
        return res.status(400).json({ mensagem: "Dados inválidos" })
    }

    try {
        let produto = await ajusteEstoque(id, quantidadeFinal, motivo, req.usuario.id)

        if (produto === null) {
            return res.status(404).json({ mensagem: "Produto não encontrado" })
        }

        res.status(200).json({
            mensagem: "Estoque ajustado com sucesso",
            produto: produto
        })
    } catch (erro) {
        console.error(erro)
        res.status(500).json({ mensagem: "Erro ao ajustar estoque" })
    }
})

// rota para ver histórico de um produto
app.get("/produtos/:id/historico", verificarToken, async (req, res) => {
    let id = Number(req.params.id)

    if (Number.isNaN(id)) {
        return res.status(400).json({ mensagem: "ID inválido" })
    }

    try {
        let historico = await listarHistorico(id)
        res.status(200).json(historico)
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao listar histórico" })
    }
})

// rota para ver todo o histórico
app.get("/estoque/historico", verificarToken, verificarAdmin, async (req, res) => {
    try {
        let historico = await listarTodoHistorico()
        res.status(200).json(historico)
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao listar histórico" })
    }
})
// rota para definir estoque mínimo
app.put("/produtos/:id/estoque-minimo", verificarToken, verificarAdmin, async (req, res) => {

    let id = Number(req.params.id)
    let { estoqueMinimo } = req.body

    if (Number.isNaN(id)) {
        return res.status(400).json({
            mensagem: "ID inválido"
        })
    }

    if (typeof estoqueMinimo !== "number" || estoqueMinimo < 0) {
        return res.status(400).json({
            mensagem: "Estoque mínimo inválido"
        })
    }

    try {
        let produto = await definirEstoqueMinimo(id, estoqueMinimo)

        if (produto === null) {
            return res.status(404).json({
                mensagem: "Produto não encontrado"
            })
        }

        res.status(200).json({
            mensagem: "Estoque mínimo atualizado com sucesso",
            produto: produto
        })

    } catch (erro) {
        console.log(erro)

        res.status(500).json({
            mensagem: "Erro ao atualizar estoque mínimo"
        })
    }
})

// rota para listar produtos sem estoque
app.get("/produtos/sem-estoque", verificarToken, async (req, res) => {

    try {
        let produtos = await produtosSemEstoque()

        res.status(200).json(produtos)

    } catch (erro) {
        console.log(erro)

        res.status(500).json({
            mensagem: "Erro ao listar produtos sem estoque"
        })
    }
})

// rota para listar produtos com estoque baixo
app.get("/produtos/estoque-baixo", verificarToken, async (req, res) => {

    try {
        let produtos = await produtosEstoqueBaixo()

        res.status(200).json(produtos)

    } catch (erro) {
        console.log(erro)

        res.status(500).json({
            mensagem: "Erro ao listar produtos com estoque baixo"
        })
    }
})

// rota para atualizar um produto
app.put("/produtos/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) {
        return res.status(400).json({ mensagem: "ID inválido" })
    }

    let { nome, preco, estoque } = req.body

    if (typeof nome !== "string" || nome.trim() === "" || typeof preco !== "number" || preco <= 0 || typeof estoque !== "number" || estoque < 0) {
        return res.status(400).json({ mensagem: "Dados do produto inválidos" })
    }

    try {
        let produto = await alterarProduto(id, nome.trim(), preco, estoque)
        if (produto === null) {
            return res.status(404).json({ mensagem: "Produto não encontrado" })
        }
        res.status(200).json(produto)
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao alterar produto" })
    }
})

// rota para atualizar um produto
app.put("/produtos/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    
    if (Number.isNaN(id)) {
        return res.status(400).json({ mensagem: "ID inválido" })
    }

    let { nome, preco, estoque } = req.body

    // validação dos dados recebidos
    if (typeof nome !== "string" || nome.trim() === "" || 
        typeof preco !== "number" || preco <= 0 || 
        typeof estoque !== "number" || estoque < 0) {
        
        return res.status(400).json({ mensagem: "Dados do produto inválidos" })
    }

    try {
        let produto = await alterarProduto(id, nome.trim(), preco, estoque)
        
        if (produto === null) {
            return res.status(404).json({ mensagem: "Produto não encontrado" })
        }
        
        res.status(200).json({ 
            mensagem: "Produto atualizado com sucesso", 
            produto: produto 
        })
    } catch (erro) {
        console.error("Erro ao alterar produto:", erro)
        res.status(500).json({ mensagem: "Erro interno ao alterar produto" })
    }
})

// rota de pesquisa avançada
app.get("/produtos/pesquisar", verificarToken, async (req, res) => {
    try {
        let filtros = {
            nome: req.query.nome,
            preco_min: req.query.preco_min,
            preco_max: req.query.preco_max,
            estoque_min: req.query.estoque_min,
            estoque_max: req.query.estoque_max,
            ordenar: req.query.ordenar,
            pagina: req.query.pagina,
            limite: req.query.limite
        }

        let produtos = await pesquisarProdutos(filtros)
        let total = await contarProdutos(filtros)

        let pagina = Number(filtros.pagina) || 1
        let limite = Number(filtros.limite) || 10

        res.status(200).json({
            produtos: produtos,
            total: total,
            pagina: pagina,
            limite: limite,
            totalPaginas: Math.ceil(total / limite)
        })
    } catch (erro) {
        console.error("Erro ao pesquisar produtos:", erro)
        res.status(500).json({ mensagem: "Erro ao pesquisar produtos" })
    }
})
// listar categorias
app.get("/categorias", verificarToken, async (req, res) => {
    try {
        let categorias = await listarCategorias()
        res.status(200).json(categorias)
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao listar categorias" })
    }
})

// criar categoria
app.post("/categorias", verificarToken, verificarAdmin, async (req, res) => {
    let { nome, descricao } = req.body
    if (typeof nome !== "string" || nome.trim() === "") {
        return res.status(400).json({ mensagem: "Nome da categoria é obrigatório" })
    }
    try {
        let categoria = await criarCategoria(nome.trim(), descricao)
        res.status(201).json(categoria)
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ mensagem: "Esta categoria já existe" })
        }
        res.status(500).json({ mensagem: "Erro ao criar categoria" })
    }
})

// atualizar categoria
app.put("/categorias/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { nome, descricao } = req.body

    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") {
        return res.status(400).json({ mensagem: "Dados inválidos" })
    }

    try {
        let categoria = await alterarCategoria(id, nome.trim(), descricao)
        if (!categoria) return res.status(404).json({ mensagem: "Categoria não encontrada" })
        res.status(200).json(categoria)
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao atualizar categoria" })
    }
})

// eliminar categoria
app.delete("/categorias/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })

    try {
        // não deixar apagar se houver produtos nesta categoria
        let totalProdutos = await contarProdutosPorCategoria(id)
        if (totalProdutos > 0) {
            return res.status(400).json({ 
                mensagem: `Não é possível eliminar. Existem ${totalProdutos} produtos nesta categoria.` 
            })
        }

        let eliminado = await eliminarCategoria(id)
        if (!eliminado) return res.status(404).json({ mensagem: "Categoria não encontrada" })

        res.status(200).json({ mensagem: "Categoria eliminada com sucesso" })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao eliminar categoria" })
    }
})

app.get("/fornecedores", verificarToken, async (req, res) => {
    try {
        res.json(await listarFornecedores())
    } catch (e) { res.status(500).json({ mensagem: "Erro" }) }
})

// criar
app.post("/fornecedores", verificarToken, verificarAdmin, async (req, res) => {
    try {
        const f = await criarFornecedor(req.body.nome, req.body.contacto, req.body.email)
        res.status(201).json(f)
    } catch (e) { res.status(500).json({ mensagem: "Erro ao criar" }) }
})

// atualizar
app.put("/fornecedores/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { nome, contacto, email } = req.body

    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") {
        return res.status(400).json({ mensagem: "Dados inválidos" })
    }

    try {
        let fornecedor = await alterarFornecedor(id, nome.trim(), contacto, email)
        
        if (!fornecedor) {
            return res.status(404).json({ mensagem: "Fornecedor não encontrado" })
        }

        res.status(200).json({
            mensagem: "Fornecedor atualizado com sucesso",
            fornecedor: fornecedor
        })
    } catch (e) {
        console.error(e)
        res.status(500).json({ mensagem: "Erro ao atualizar fornecedor" })
    }
})

// eliminar
app.delete("/fornecedores/:id", verificarToken, verificarAdmin, async (req, res) => {
    try {
        await eliminarFornecedor(req.params.id)
        res.json({ mensagem: "Eliminado" })
    } catch (e) { res.status(400).json({ mensagem: e.message }) }
})


app.listen(3000, () => {
    console.log("Servidor ligado na porta 3000")
})