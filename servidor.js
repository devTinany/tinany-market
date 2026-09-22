const express = require("express")
const conexao = require("./database/conexao")
const jwt = require("jsonwebtoken")

// middlewares
const verificarToken = require("./middleware/auth")
const verificarAdmin = require("./middleware/admin")

// serviços
const {
    carregarProdutos, criarProduto, alterarProduto, eliminarProduto,
    entradaEstoque, saidaEstoque, ajusteEstoque, definirEstoqueMinimo,
    produtosSemEstoque, produtosEstoqueBaixo, pesquisarProdutos, contarProdutos,
    listarHistorico, listarTodoHistorico      
} = require("./servicos/produtoService")

const { loginUsuario, criarUsuario, listarUsuarios, alterarUsuario, eliminarUsuario } = require("./servicos/usuarioService")

const { listarCategorias, criarCategoria, alterarCategoria, eliminarCategoria, contarProdutosPorCategoria } = require("./servicos/categoriaservice")

const { listarClientes, buscarClientePorId, criarCliente, alterarCliente, eliminarCliente, historicoCompras, pesquisarClientes } = require("./servicos/clienteService")

const { listarFornecedores, criarFornecedor, alterarFornecedor, eliminarFornecedor } = require("./servicos/fornecedorService")

const { finalizarVenda, listarVendasRecentes, verDetalhesVenda } = require("./servicos/vendaService")

const carrinhoService = require("./servicos/carrinhoService")

const { abrirCaixa, fecharCaixa, adicionarMovimento, listarMovimentos, listarCaixas, verDetalhesCaixa, verificarCaixaAberto } = require("./servicos/caixaService")
const app = express()
app.use(express.json())

// rotas de autenticação
app.post("/login", async (req, res) => { 
    let { email, senha } = req.body 
    if (!email || !senha) { 
        return res.status(400).json({ mensagem: "Email e senha são obrigatórios" }) 
    } 

    let usuario = await loginUsuario(email, senha) 
    if (!usuario) { 
        return res.status(401).json({ mensagem: "Email ou senha incorretos" }) 
    }

    let token = jwt.sign(
        { id: usuario.id, email: usuario.email, tipo: usuario.tipo },
        process.env.JWT_SECRET || "segredo_super_secreto", // se nao houver .env
        { expiresIn: "1h" }
    )
    
    res.json({ usuario: usuario, token: token }) 
})

// rotas de usuários
app.get("/usuarios", verificarToken, verificarAdmin, async (req, res) => {
    try {
        let usuarios = await listarUsuarios()
        res.status(200).json(usuarios)
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao listar utilizadores" })
    }
})

app.post("/usuarios", verificarToken, verificarAdmin, async (req, res) => {
    let { nome, email, senha, tipo } = req.body
    if (typeof nome !== "string" || nome.trim() === "" || typeof email !== "string" || email.trim() === "" || typeof senha !== "string" || senha.length < 6) {
        return res.status(400).json({ mensagem: "Dados do utilizador inválidos" })
    }

    try {
        let usuario = await criarUsuario(nome.trim(), email.trim(), senha, tipo || "funcionario")
        res.status(201).json(usuario)
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ mensagem: "Email já cadastrado" })
        }
        res.status(500).json({ mensagem: "Erro ao criar utilizador" })
    }
})

app.put("/usuarios/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })

    let { nome, email, senha, tipo } = req.body
    if (typeof nome !== "string" || nome.trim() === "" || typeof email !== "string" || email.trim() === "" || (tipo !== "admin" && tipo !== "funcionario")) {
        return res.status(400).json({ mensagem: "Dados do utilizador inválidos" })
    }

    try {
        let usuario = await alterarUsuario(id, nome.trim(), email.trim(), senha, tipo)
        if (usuario === null) return res.status(404).json({ mensagem: "Utilizador não encontrado" })
        res.status(200).json(usuario)
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ mensagem: "Email já cadastrado" })
        res.status(500).json({ mensagem: "Erro ao alterar utilizador" })
    }
})

app.delete("/usuarios/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })
    if (id === req.usuario.id) return res.status(400).json({ mensagem: "Não é possível eliminar o próprio utilizador" })

    try {
        let resultado = await eliminarUsuario(id)
        if (resultado === null) return res.status(404).json({ mensagem: "Utilizador não encontrado" })
        res.status(200).json({ mensagem: "Utilizador eliminado com sucesso" })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao eliminar utilizador" })
    }
})

// rotas de produtos
app.get("/produtos", verificarToken, async (req, res) => {
    try {
        let produtos = await carregarProdutos()
        res.status(200).json(produtos)
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao listar produtos" })
    }
})

app.post("/produtos", verificarToken, verificarAdmin, async (req, res) => {
    let { nome, preco, estoque, estoque_minimo, categoria_id, fornecedor_id } = req.body
    
    if (typeof nome !== "string" || nome.trim() === "" || typeof preco !== "number" || preco <= 0 || typeof estoque !== "number" || estoque < 0) {
        return res.status(400).json({ mensagem: "Dados do produto inválidos" })
    }

    try {
        let produto = await criarProduto(nome.trim(), preco, estoque, estoque_minimo || 5, categoria_id || null, fornecedor_id || null)
        res.status(201).json({ mensagem: "Produto criado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao criar produto" })
    }
})

app.put("/produtos/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })

    let { nome, preco, estoque, estoque_minimo, categoria_id, fornecedor_id } = req.body
    if (typeof nome !== "string" || nome.trim() === "" || typeof preco !== "number" || preco <= 0 || typeof estoque !== "number" || estoque < 0) {
        return res.status(400).json({ mensagem: "Dados do produto inválidos" })
    }

    try {
        let produto = await alterarProduto(id, nome.trim(), preco, estoque, estoque_minimo, categoria_id, fornecedor_id)
        if (produto === null) return res.status(404).json({ mensagem: "Produto não encontrado" })
        res.status(200).json({ mensagem: "Produto atualizado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao alterar produto" })
    }
})

app.delete("/produtos/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })

    try {
        let eliminado = await eliminarProduto(id)
        if (!eliminado) return res.status(404).json({ mensagem: "Produto não encontrado" })
        res.json({ mensagem: "Produto eliminado com sucesso" })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao eliminar produto" })
    }
})

app.get("/produtos/pesquisar", verificarToken, async (req, res) => {
    try {
        let filtros = {
            nome: req.query.nome, preco_min: req.query.preco_min, preco_max: req.query.preco_max,
            estoque_min: req.query.estoque_min, estoque_max: req.query.estoque_max,
            ordenar: req.query.ordenar, pagina: req.query.pagina, limite: req.query.limite
        }
        let produtos = await pesquisarProdutos(filtros)
        let total = await contarProdutos(filtros)
        let pagina = Number(filtros.pagina) || 1
        let limite = Number(filtros.limite) || 10

        res.status(200).json({ produtos, total, pagina, limite, totalPaginas: Math.ceil(total / limite) })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao pesquisar produtos" })
    }
})

app.get("/produtos/sem-estoque", verificarToken, async (req, res) => {
    try {
        res.status(200).json(await produtosSemEstoque())
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao listar produtos sem estoque" })
    }
})

app.get("/produtos/estoque-baixo", verificarToken, async (req, res) => {
    try {
        res.status(200).json(await produtosEstoqueBaixo())
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao listar produtos com estoque baixo" })
    }
})

app.put("/produtos/:id/estoque-minimo", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { estoqueMinimo } = req.body
    if (Number.isNaN(id) || typeof estoqueMinimo !== "number" || estoqueMinimo < 0) {
        return res.status(400).json({ mensagem: "Dados inválidos" })
    }
    try {
        let produto = await definirEstoqueMinimo(id, estoqueMinimo)
        if (produto === null) return res.status(404).json({ mensagem: "Produto não encontrado" })
        res.status(200).json({ mensagem: "Estoque mínimo atualizado", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao atualizar estoque mínimo" })
    }
})

// rotas de estoque avançado
app.post("/produtos/:id/entrada", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidade, motivo } = req.body
    if (Number.isNaN(id) || typeof quantidade !== "number" || quantidade <= 0) return res.status(400).json({ mensagem: "Dados inválidos" })

    try {
        let produto = await entradaEstoque(id, quantidade, motivo, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "Produto não encontrado" })
        res.status(200).json({ mensagem: "Estoque atualizado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao atualizar estoque" })
    }
})

app.post("/produtos/:id/saida", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidade, motivo } = req.body
    if (Number.isNaN(id) || typeof quantidade !== "number" || quantidade <= 0) return res.status(400).json({ mensagem: "Dados inválidos" })

    try {
        let produto = await saidaEstoque(id, quantidade, motivo, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "Produto não encontrado ou estoque insuficiente" })
        res.status(200).json({ mensagem: "Estoque atualizado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao atualizar estoque" })
    }
})

app.post("/produtos/:id/ajuste", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidadeFinal, motivo } = req.body
    if (Number.isNaN(id) || typeof quantidadeFinal !== "number" || quantidadeFinal < 0) return res.status(400).json({ mensagem: "Dados inválidos" })

    try {
        let produto = await ajusteEstoque(id, quantidadeFinal, motivo, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "Produto não encontrado" })
        res.status(200).json({ mensagem: "Estoque ajustado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao ajustar estoque" })
    }
})

app.get("/produtos/:id/historico", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })
    try {
        res.status(200).json(await listarHistorico(id))
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao listar histórico" })
    }
})

app.get("/estoque/historico", verificarToken, verificarAdmin, async (req, res) => {
    try {
        res.status(200).json(await listarTodoHistorico())
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao listar histórico" })
    }
})

// rotas de categorias
app.get("/categorias", verificarToken, async (req, res) => {
    try { res.status(200).json(await listarCategorias()) } 
    catch (erro) { res.status(500).json({ mensagem: "Erro ao listar categorias" }) }
})

app.get("/categorias/lista", verificarToken, async (req, res) => {
    try {
        let [categorias] = await conexao.promise().query("SELECT id, nome FROM categorias ORDER BY nome ASC")
        res.json(categorias)
    } catch (erro) { res.status(500).json({ mensagem: "Erro" }) }
})

app.post("/categorias", verificarToken, verificarAdmin, async (req, res) => {
    let { nome, descricao } = req.body
    if (typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "Nome é obrigatório" })
    try {
        res.status(201).json(await criarCategoria(nome.trim(), descricao))
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ mensagem: "Categoria já existe" })
        res.status(500).json({ mensagem: "Erro ao criar categoria" })
    }
})

app.put("/categorias/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { nome, descricao } = req.body
    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "Dados inválidos" })
    try {
        let categoria = await alterarCategoria(id, nome.trim(), descricao)
        if (!categoria) return res.status(404).json({ mensagem: "Categoria não encontrada" })
        res.status(200).json(categoria)
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao atualizar categoria" }) }
})

app.delete("/categorias/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })
    try {
        let totalProdutos = await contarProdutosPorCategoria(id)
        if (totalProdutos > 0) return res.status(400).json({ mensagem: `Não é possível eliminar. Existem ${totalProdutos} produtos nesta categoria.` })
        
        let eliminado = await eliminarCategoria(id)
        if (!eliminado) return res.status(404).json({ mensagem: "Categoria não encontrada" })
        res.status(200).json({ mensagem: "Categoria eliminada com sucesso" })
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao eliminar categoria" }) }
})

// rotas de fornecedores
app.get("/fornecedores", verificarToken, async (req, res) => {
    try { res.json(await listarFornecedores()) } 
    catch (e) { res.status(500).json({ mensagem: "Erro" }) }
})

app.get("/fornecedores/lista", verificarToken, async (req, res) => {
    try {
        let [fornecedores] = await conexao.promise().query("SELECT id, nome FROM fornecedores ORDER BY nome ASC")
        res.json(fornecedores)
    } catch (erro) { res.status(500).json({ mensagem: "Erro" }) }
})

app.post("/fornecedores", verificarToken, verificarAdmin, async (req, res) => {
    try {
        res.status(201).json(await criarFornecedor(req.body.nome, req.body.contacto, req.body.email))
    } catch (e) { res.status(500).json({ mensagem: "Erro ao criar" }) }
})

app.put("/fornecedores/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { nome, contacto, email } = req.body
    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "Dados inválidos" })
    try {
        let fornecedor = await alterarFornecedor(id, nome.trim(), contacto, email)
        if (!fornecedor) return res.status(404).json({ mensagem: "Fornecedor não encontrado" })
        res.status(200).json({ mensagem: "Fornecedor atualizado com sucesso", fornecedor })
    } catch (e) { res.status(500).json({ mensagem: "Erro ao atualizar fornecedor" }) }
})

app.delete("/fornecedores/:id", verificarToken, verificarAdmin, async (req, res) => {
    try {
        await eliminarFornecedor(req.params.id)
        res.json({ mensagem: "Eliminado" })
    } catch (e) { res.status(400).json({ mensagem: e.message }) }
})

// rotas de clientes
app.get("/clientes", verificarToken, async (req, res) => {
    try { res.status(200).json(await listarClientes()) } 
    catch (erro) { res.status(500).json({ mensagem: "Erro ao listar clientes" }) }
})

app.get("/clientes/pesquisar", verificarToken, async (req, res) => {
    try {
        let termo = req.query.termo || ""
        if (termo.trim() === "") return res.status(400).json({ mensagem: "Termo de pesquisa vazio" })
        res.status(200).json(await pesquisarClientes(termo.trim()))
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao pesquisar" }) }
})

app.get("/clientes/:id", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })
    try {
        let cliente = await buscarClientePorId(id)
        if (!cliente) return res.status(404).json({ mensagem: "Cliente não encontrado" })
        res.status(200).json(cliente)
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao buscar cliente" }) }
})

app.post("/clientes", verificarToken, async (req, res) => {
    let { nome, telefone, email, endereco, nif } = req.body
    if (typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "Nome é obrigatório" })
    try {
        let cliente = await criarCliente(nome.trim(), telefone, email, endereco, nif)
        res.status(201).json({ mensagem: "Cliente cadastrado com sucesso", cliente })
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao criar cliente" }) }
})

app.put("/clientes/:id", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    let { nome, telefone, email, endereco, nif } = req.body
    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "Dados inválidos" })
    try {
        let cliente = await alterarCliente(id, nome.trim(), telefone, email, endereco, nif)
        if (!cliente) return res.status(404).json({ mensagem: "Cliente não encontrado" })
        res.status(200).json({ mensagem: "Cliente atualizado com sucesso", cliente })
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao atualizar cliente" }) }
})

app.delete("/clientes/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })
    try {
        let eliminado = await eliminarCliente(id)
        if (!eliminado) return res.status(404).json({ mensagem: "Cliente não encontrado" })
        res.status(200).json({ mensagem: "Cliente eliminado com sucesso" })
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao eliminar cliente" }) }
})

app.get("/clientes/:id/historico", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })
    try {
        let cliente = await buscarClientePorId(id)
        if (!cliente) return res.status(404).json({ mensagem: "Cliente não encontrado" })
        let compras = await historicoCompras(id)
        res.status(200).json({ cliente, compras, totalCompras: compras.length })
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao buscar histórico" }) }
})

// rotas de carrinho
app.get("/carrinho", verificarToken, (req, res) => {
    try { res.status(200).json(carrinhoService.obterCarrinho(req.usuario.id)) } 
    catch (erro) { res.status(500).json({ mensagem: "Erro ao obter carrinho" }) }
})

app.post("/carrinho/adicionar", verificarToken, async (req, res) => {
    let { produto_id, quantidade } = req.body
    if (typeof produto_id !== "number" || produto_id <= 0) return res.status(400).json({ mensagem: "ID do produto inválido" })
    quantidade = quantidade || 1
    
    try {
        let [produtos] = await conexao.promise().query("SELECT id, nome, preco, estoque FROM produtos WHERE id = ?", [produto_id])
        if (produtos.length === 0) return res.status(404).json({ mensagem: "Produto não encontrado" })
        
        let produto = produtos[0]
        let carrinhoAtual = carrinhoService.obterCarrinho(req.usuario.id)
        let itemExistente = carrinhoAtual.itens.find(i => i.produto_id === produto_id)
        let quantidadeNoCarrinho = itemExistente ? itemExistente.quantidade : 0
        
        if (quantidadeNoCarrinho + quantidade > produto.estoque) {
            return res.status(400).json({ mensagem: `Estoque insuficiente. Disponível: ${produto.estoque}` })
        }
        
        let carrinho = carrinhoService.adicionarItem(req.usuario.id, produto, quantidade)
        res.status(200).json({ mensagem: "Produto adicionado ao carrinho", carrinho })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao adicionar produto" })
    }
})

app.delete("/carrinho/remover/:produtoId", verificarToken, (req, res) => {
    let produtoId = Number(req.params.produtoId)
    if (Number.isNaN(produtoId)) return res.status(400).json({ mensagem: "ID do produto inválido" })
    try {
        res.status(200).json({ mensagem: "Produto removido", carrinho: carrinhoService.removerItem(req.usuario.id, produtoId) })
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao remover produto" }) }
})

app.put("/carrinho/atualizar", verificarToken, (req, res) => {
    let { produto_id, quantidade } = req.body
    if (typeof produto_id !== "number" || typeof quantidade !== "number") return res.status(400).json({ mensagem: "Dados inválidos" })
    try {
        res.status(200).json({ mensagem: "Quantidade atualizada", carrinho: carrinhoService.atualizarQuantidade(req.usuario.id, produto_id, quantidade) })
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao atualizar quantidade" }) }
})

app.post("/carrinho/desconto", verificarToken, (req, res) => {
    let { desconto } = req.body
    if (typeof desconto !== "number" || desconto < 0) return res.status(400).json({ mensagem: "Desconto inválido" })
    try {
        res.status(200).json({ mensagem: "Desconto aplicado", carrinho: carrinhoService.aplicarDesconto(req.usuario.id, desconto) })
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao aplicar desconto" }) }
})

app.delete("/carrinho/limpar", verificarToken, (req, res) => {
    try {
        res.status(200).json({ mensagem: "Carrinho limpo", carrinho: carrinhoService.limparCarrinho(req.usuario.id) })
    } catch (erro) { res.status(500).json({ mensagem: "Erro ao limpar carrinho" }) }
})

// rotas de vendas
app.post("/vendas/finalizar", verificarToken, async (req, res) => {
    const { cliente_id, forma_pagamento } = req.body
    try {
        const carrinho = carrinhoService.obterCarrinho(req.usuario.id)
        if (carrinho.itens.length === 0) return res.status(400).json({ mensagem: "O carrinho está vazio" })

        const resultado = await finalizarVenda(req.usuario.id, cliente_id, forma_pagamento, carrinho.itens, carrinho.total)
        res.status(201).json({ mensagem: "Venda finalizada com sucesso!", venda: resultado })
    } catch (erro) {
        res.status(400).json({ mensagem: erro.message || "Erro ao processar venda" })
    }
})

app.get("/vendas", verificarToken, async (req, res) => {
    try {
        res.status(200).json(await listarVendasRecentes(20))
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao listar vendas" })
    }
})

app.get("/vendas/:id", verificarToken, async (req, res) => {
    const id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })
    try {
        const detalhes = await verDetalhesVenda(id)
        if (!detalhes) return res.status(404).json({ mensagem: "Venda não encontrada" })
        res.status(200).json(detalhes)
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao buscar detalhes da venda" })
    }
})

// rotas de caixa

// abrir caixa
app.post("/caixa/abrir", verificarToken, async (req, res) => {
    let { valor_inicial, observacoes } = req.body
    
    try {
        // verificar se já tem caixa aberto
        let caixaAberto = await verificarCaixaAberto(req.usuario.id)
        if (caixaAberto) {
            return res.status(400).json({ 
                mensagem: "Já existe um caixa aberto",
                caixa: caixaAberto
            })
        }
        
        let caixa = await abrirCaixa(req.usuario.id, valor_inicial || 0, observacoes)
        res.status(201).json({ mensagem: "Caixa aberto com sucesso", caixa })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao abrir caixa" })
    }
})

// fechar caixa
app.post("/caixa/:id/fechar", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    let { valor_final, observacoes } = req.body
    
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })
    
    try {
        let caixa = await fecharCaixa(id, valor_final, observacoes)
        if (!caixa) return res.status(404).json({ mensagem: "Caixa não encontrado ou já fechado" })
        
        res.status(200).json({ mensagem: "Caixa fechado com sucesso", caixa })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao fechar caixa" })
    }
})

// adicionar movimento ao caixa
app.post("/caixa/:id/movimento", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    let { tipo, valor, descricao } = req.body
    
    if (Number.isNaN(id) || (tipo !== 'entrada' && tipo !== 'saida') || typeof valor !== 'number' || valor <= 0) {
        return res.status(400).json({ mensagem: "Dados inválidos" })
    }
    
    try {
        let movimento = await adicionarMovimento(id, tipo, valor, descricao)
        res.status(201).json({ mensagem: "Movimento adicionado", movimento })
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao adicionar movimento" })
    }
})

// listar caixas
app.get("/caixa", verificarToken, async (req, res) => {
    try {
        let somenteAbertos = req.query.abertos === 'true'
        let caixas = await listarCaixas(somenteAbertos)
        res.status(200).json(caixas)
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao listar caixas" })
    }
})

// ver detalhes de um caixa
app.get("/caixa/:id", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "ID inválido" })
    
    try {
        let caixa = await verDetalhesCaixa(id)
        if (!caixa) return res.status(404).json({ mensagem: "Caixa não encontrado" })
        res.status(200).json(caixa)
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao buscar caixa" })
    }
})

// ver meu caixa aberto
app.get("/caixa/meu", verificarToken, async (req, res) => {
    try {
        let caixa = await verificarCaixaAberto(req.usuario.id)
        if (!caixa) return res.status(404).json({ mensagem: "Nenhum caixa aberto" })
        
        let detalhes = await verDetalhesCaixa(caixa.id)
        res.status(200).json(detalhes)
    } catch (erro) {
        res.status(500).json({ mensagem: "Erro ao buscar caixa" })
    }
})


app.listen(3000, () => {
    console.log(" Servidor ligado na porta 3000")
})