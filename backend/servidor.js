const express = require("express")
const cors = require("cors")
const conexao = require("./database/conexao")
const jwt = require("jsonwebtoken")
const app = express()


app.use(express.json())
app.use(cors())

const verificarToken = require("./middleware/auth")
const verificarAdmin = require("./middleware/admin")

const {
    carregarProdutos, criarProduto, alterarProduto, eliminarProduto,
    entradaEstoque, saidaEstoque, ajusteEstoque, definirEstoqueMinimo,
    produtosSemEstoque, produtosEstoqueBaixo, pesquisarProdutos, contarProdutos,
    listarHistorico, listarTodoHistorico      
} = require("./servicos/produtoService")

const { loginUsuario, criarUsuario, listarUsuarios, alterarUsuario, eliminarUsuario } = require("./servicos/usuarioService")

const { listarCategorias, criarCategoria, alterarCategoria, eliminarCategoria, contarProdutosPorCategoria } = require("./servicos/categoriaService")

const { listarClientes, buscarClientePorId, criarCliente, alterarCliente, eliminarCliente, historicoCompras, pesquisarClientes } = require("./servicos/clienteService")

const { listarFornecedores, criarFornecedor, alterarFornecedor, eliminarFornecedor } = require("./servicos/fornecedorService")

const { finalizarVenda, listarVendasRecentes, verDetalhesVenda } = require("./servicos/vendaService")

const carrinhoService = require("./servicos/carrinhoService")

const { abrirCaixa, fecharCaixa, adicionarMovimento, listarCaixas, verDetalhesCaixa, verificarCaixaAberto } = require("./servicos/caixaService")

const { processarPagamento, obterPagamentosVenda } = require("./servicos/pagamentoService")

const { 
    dashboardGeral, 
    vendasPorPeriodo, 
    produtosMaisVendidos, 
    clientesTop, 
    metodosPagamento, 
    resumoMensal,
    produtosEstoqueBaixoRelatorio,
    produtosSemEstoqueRelatorio,
    vendasPorCategoria
} = require("./servicos/relatorioService")

const { 
    verificarPermissao, 
    listarPermissoesNivel, 
    listarNiveisAcesso, 
    atualizarPermissao, 
    registarLog, 
    listarLogs, 
    alterarNivelAcesso 
} = require("./servicos/permissaoService")
const verificarPermissaoMiddleware = require("./middleware/permissao")

const { buscarDadosVenda, gerarReciboTexto, gerarReciboPDF } = require("./servicos/reciboService")

const { 
    listarPromocoes, 
    listarPromocoesAtivas, 
    criarPromocao, 
    atualizarPromocao, 
    eliminarPromocao, 
    togglePromocao,
    calcularDescontoCarrinho
} = require("./servicos/promocaoService")

const { 
    criarEncomenda, 
    listarEncomendas, 
    verDetalhesEncomenda, 
    atualizarEstado, 
    cancelarEncomenda, 
    encomendasDoCliente,
    estatisticasEncomendas
} = require("./servicos/encomendaService")

app.post("/login", async (req, res) => { 
    console.log(" [BACKEND] Rota /login chamada!");
    console.log(" [BACKEND] req.body recebido:", req.body);
    
    let { email, senha } = req.body 
    if (!email || !senha) { 
        console.log("[BACKEND] Email ou senha faltando no body");
        return res.status(400).json({ mensagem: "email e senha sao obrigatorios" }) 
    } 

    console.log(` [BACKEND] A tentar fazer login para: ${email}`);
    let usuario = await loginUsuario(email, senha);
    console.log(" [BACKEND] Resultado de loginUsuario:", usuario);
    
    if (!usuario) { 
        console.log(" [BACKEND] Utilizador não encontrado ou senha incorreta. Retornando 401.");
        return res.status(401).json({ mensagem: "email ou senha incorretos" }) 
    }

    console.log(" [BACKEND] Login bem-sucedido! A gerar token...");
    let token = jwt.sign(
        { id: usuario.id, email: usuario.email, tipo: usuario.tipo },
        process.env.JWT_SECRET || "segredo_super_secreto",
        { expiresIn: "1h" }
    )
    
    res.json({ usuario: usuario, token: token }) 
})

app.get("/usuarios", verificarToken, verificarAdmin, async (req, res) => {
    try {
        let usuarios = await listarUsuarios()
        res.status(200).json(usuarios)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar utilizadores" })
    }
})

app.post("/usuarios", verificarToken, verificarAdmin, async (req, res) => {
    let { nome, email, senha, tipo } = req.body
    if (typeof nome !== "string" || nome.trim() === "" || typeof email !== "string" || email.trim() === "" || typeof senha !== "string" || senha.length < 6) {
        return res.status(400).json({ mensagem: "dados do utilizador invalidos" })
    }

    try {
        let usuario = await criarUsuario(nome.trim(), email.trim(), senha, tipo || "funcionario")
        res.status(201).json(usuario)
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ mensagem: "email ja cadastrado" })
        }
        res.status(500).json({ mensagem: "erro ao criar utilizador" })
    }
})

app.put("/usuarios/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    let { nome, email, senha, tipo } = req.body
    if (typeof nome !== "string" || nome.trim() === "" || typeof email !== "string" || email.trim() === "" || (tipo !== "admin" && tipo !== "funcionario")) {
        return res.status(400).json({ mensagem: "dados do utilizador invalidos" })
    }

    try {
        let usuario = await alterarUsuario(id, nome.trim(), email.trim(), senha, tipo)
        if (usuario === null) return res.status(404).json({ mensagem: "utilizador nao encontrado" })
        res.status(200).json(usuario)
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ mensagem: "email ja cadastrado" })
        res.status(500).json({ mensagem: "erro ao alterar utilizador" })
    }
})

app.post("/cadastro", async (req, res) => {
  let { nome, email, senha } = req.body
  
  if (typeof nome !== "string" || nome.trim() === "" || 
      typeof email !== "string" || email.trim() === "" || 
      typeof senha !== "string" || senha.length < 6) {
    return res.status(400).json({ mensagem: "dados invalidos" })
  }

  try {
    let usuario = await criarUsuario(nome.trim(), email.trim(), senha, "funcionario")
    res.status(201).json({ mensagem: "utilizador criado com sucesso", usuario })
  } catch (erro) {
    if (erro.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensagem: "email ja cadastrado" })
    }
    console.error("ERRO REAL NO CADASTRO:", erro)
    res.status(500).json({ 
      mensagem: "erro ao criar utilizador", 
      detalhe: erro.message
    })
  }
})

app.delete("/usuarios/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    if (id === req.usuario.id) return res.status(400).json({ mensagem: "nao e possivel eliminar o proprio utilizador" })

    try {
        let resultado = await eliminarUsuario(id)
        if (resultado === null) return res.status(404).json({ mensagem: "utilizador nao encontrado" })
        res.status(200).json({ mensagem: "utilizador eliminado com sucesso" })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao eliminar utilizador" })
    }
})

app.get("/produtos", verificarToken, async (req, res) => {
    try {
        let produtos = await carregarProdutos()
        res.status(200).json(produtos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar produtos" })
    }
})

app.post("/produtos", verificarToken, verificarAdmin, async (req, res) => {
    let { nome, preco, estoque, estoque_minimo, categoria_id, fornecedor_id } = req.body
    
    if (typeof nome !== "string" || nome.trim() === "" || typeof preco !== "number" || preco <= 0 || typeof estoque !== "number" || estoque < 0) {
        return res.status(400).json({ mensagem: "dados do produto invalidos" })
    }

    try {
        let produto = await criarProduto(nome.trim(), preco, estoque, estoque_minimo || 5, categoria_id || null, fornecedor_id || null)
        res.status(201).json({ mensagem: "produto criado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao criar produto" })
    }
})

app.put("/produtos/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    let { nome, preco, estoque, estoque_minimo, categoria_id, fornecedor_id } = req.body
    if (typeof nome !== "string" || nome.trim() === "" || typeof preco !== "number" || preco <= 0 || typeof estoque !== "number" || estoque < 0) {
        return res.status(400).json({ mensagem: "dados do produto invalidos" })
    }

    try {
        let produto = await alterarProduto(id, nome.trim(), preco, estoque, estoque_minimo, categoria_id, fornecedor_id)
        if (produto === null) return res.status(404).json({ mensagem: "produto nao encontrado" })
        res.status(200).json({ mensagem: "produto atualizado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao alterar produto" })
    }
})

app.delete("/produtos/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let eliminado = await eliminarProduto(id)
        if (!eliminado) return res.status(404).json({ mensagem: "produto nao encontrado" })
        res.json({ mensagem: "produto eliminado com sucesso" })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao eliminar produto" })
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
        res.status(500).json({ mensagem: "erro ao pesquisar produtos" })
    }
})

app.get("/produtos/sem-estoque", verificarToken, async (req, res) => {
    try {
        res.status(200).json(await produtosSemEstoque())
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar produtos sem estoque" })
    }
})

app.get("/produtos/estoque-baixo", verificarToken, async (req, res) => {
    try {
        res.status(200).json(await produtosEstoqueBaixo())
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar produtos com estoque baixo" })
    }
})

app.put("/produtos/:id/estoque-minimo", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { estoqueMinimo } = req.body
    if (Number.isNaN(id) || typeof estoqueMinimo !== "number" || estoqueMinimo < 0) {
        return res.status(400).json({ mensagem: "dados invalidos" })
    }
    try {
        let produto = await definirEstoqueMinimo(id, estoqueMinimo)
        if (produto === null) return res.status(404).json({ mensagem: "produto nao encontrado" })
        res.status(200).json({ mensagem: "estoque minimo atualizado", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar estoque minimo" })
    }
})

app.post("/produtos/:id/entrada", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidade, motivo } = req.body
    if (Number.isNaN(id) || typeof quantidade !== "number" || quantidade <= 0) return res.status(400).json({ mensagem: "dados invalidos" })

    try {
        let produto = await entradaEstoque(id, quantidade, motivo, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "produto nao encontrado" })
        res.status(200).json({ mensagem: "estoque atualizado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar estoque" })
    }
})

app.post("/produtos/:id/saida", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidade, motivo } = req.body
    if (Number.isNaN(id) || typeof quantidade !== "number" || quantidade <= 0) return res.status(400).json({ mensagem: "dados invalidos" })

    try {
        let produto = await saidaEstoque(id, quantidade, motivo, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "produto nao encontrado ou estoque insuficiente" })
        res.status(200).json({ mensagem: "estoque atualizado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar estoque" })
    }
})

app.post("/produtos/:id/ajuste", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { quantidadeFinal, motivo } = req.body
    if (Number.isNaN(id) || typeof quantidadeFinal !== "number" || quantidadeFinal < 0) return res.status(400).json({ mensagem: "dados invalidos" })

    try {
        let produto = await ajusteEstoque(id, quantidadeFinal, motivo, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "produto nao encontrado" })
        res.status(200).json({ mensagem: "estoque ajustado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao ajustar estoque" })
    }
})

app.get("/produtos/:id/historico", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    try {
        res.status(200).json(await listarHistorico(id))
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar historico" })
    }
})

app.get("/estoque/historico", verificarToken, verificarAdmin, async (req, res) => {
    try {
        res.status(200).json(await listarTodoHistorico())
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar historico" })
    }
})

app.get("/categorias", verificarToken, async (req, res) => {
    try { res.status(200).json(await listarCategorias()) } 
    catch (erro) { res.status(500).json({ mensagem: "erro ao listar categorias" }) }
})

app.get("/categorias/lista", verificarToken, async (req, res) => {
    try {
        let [categorias] = await conexao.query("select id, nome from categorias order by nome asc")
        res.json(categorias)
    } catch (erro) { res.status(500).json({ mensagem: "erro" }) }
})

app.post("/categorias", verificarToken, verificarAdmin, async (req, res) => {
    let { nome, descricao } = req.body
    if (typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "nome e obrigatorio" })
    try {
        res.status(201).json(await criarCategoria(nome.trim(), descricao))
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ mensagem: "categoria ja existe" })
        res.status(500).json({ mensagem: "erro ao criar categoria" })
    }
})

app.put("/categorias/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { nome, descricao } = req.body
    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "dados invalidos" })
    try {
        let categoria = await alterarCategoria(id, nome.trim(), descricao)
        if (!categoria) return res.status(404).json({ mensagem: "categoria nao encontrada" })
        res.status(200).json(categoria)
    } catch (erro) { res.status(500).json({ mensagem: "erro ao atualizar categoria" }) }
})

app.delete("/categorias/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    try {
        let totalProdutos = await contarProdutosPorCategoria(id)
        if (totalProdutos > 0) return res.status(400).json({ mensagem: `nao e possivel eliminar. existem ${totalProdutos} produtos nesta categoria.` })
        
        let eliminado = await eliminarCategoria(id)
        if (!eliminado) return res.status(404).json({ mensagem: "categoria nao encontrada" })
        res.status(200).json({ mensagem: "categoria eliminada com sucesso" })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao eliminar categoria" }) }
})


app.get("/fornecedores", verificarToken, async (req, res) => {
    try { res.json(await listarFornecedores()) } 
    catch (e) { res.status(500).json({ mensagem: "erro" }) }
})

app.get("/fornecedores/lista", verificarToken, async (req, res) => {
    try {
        let [fornecedores] = await conexao.query("select id, nome from fornecedores order by nome asc")
        res.json(fornecedores)
    } catch (erro) { res.status(500).json({ mensagem: "erro" }) }
})

app.post("/fornecedores", verificarToken, verificarAdmin, async (req, res) => {
    try {
        res.status(201).json(await criarFornecedor(req.body.nome, req.body.contacto, req.body.email))
    } catch (e) { res.status(500).json({ mensagem: "erro ao criar" }) }
})

app.put("/fornecedores/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { nome, contacto, email } = req.body
    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "dados invalidos" })
    try {
        let fornecedor = await alterarFornecedor(id, nome.trim(), contacto, email)
        if (!fornecedor) return res.status(404).json({ mensagem: "fornecedor nao encontrado" })
        res.status(200).json({ mensagem: "fornecedor atualizado com sucesso", fornecedor })
    } catch (e) { res.status(500).json({ mensagem: "erro ao atualizar fornecedor" }) }
})

app.delete("/fornecedores/:id", verificarToken, verificarAdmin, async (req, res) => {
    try {
        await eliminarFornecedor(req.params.id)
        res.json({ mensagem: "eliminado" })
    } catch (e) { res.status(400).json({ mensagem: e.message }) }
})

app.get("/clientes", verificarToken, async (req, res) => {
    try { res.status(200).json(await listarClientes()) } 
    catch (erro) { res.status(500).json({ mensagem: "erro ao listar clientes" }) }
})

app.get("/clientes/pesquisar", verificarToken, async (req, res) => {
    try {
        let termo = req.query.termo || ""
        if (termo.trim() === "") return res.status(400).json({ mensagem: "termo de pesquisa vazio" })
        res.status(200).json(await pesquisarClientes(termo.trim()))
    } catch (erro) { res.status(500).json({ mensagem: "erro ao pesquisar" }) }
})

app.get("/clientes/:id", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    try {
        let cliente = await buscarClientePorId(id)
        if (!cliente) return res.status(404).json({ mensagem: "cliente nao encontrado" })
        res.status(200).json(cliente)
    } catch (erro) { res.status(500).json({ mensagem: "erro ao buscar cliente" }) }
})

app.post("/clientes", verificarToken, async (req, res) => {
    let { nome, telefone, email, endereco, nif } = req.body
    if (typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "nome e obrigatorio" })
    try {
        let cliente = await criarCliente(nome.trim(), telefone, email, endereco, nif)
        res.status(201).json({ mensagem: "cliente cadastrado com sucesso", cliente })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao criar cliente" }) }
})

app.put("/clientes/:id", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    let { nome, telefone, email, endereco, nif } = req.body
    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "dados invalidos" })
    try {
        let cliente = await alterarCliente(id, nome.trim(), telefone, email, endereco, nif)
        if (!cliente) return res.status(404).json({ mensagem: "cliente nao encontrado" })
        res.status(200).json({ mensagem: "cliente atualizado com sucesso", cliente })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao atualizar cliente" }) }
})

app.delete("/clientes/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    try {
        let eliminado = await eliminarCliente(id)
        if (!eliminado) return res.status(404).json({ mensagem: "cliente nao encontrado" })
        res.status(200).json({ mensagem: "cliente eliminado com sucesso" })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao eliminar cliente" }) }
})

app.get("/clientes/:id/historico", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    try {
        let cliente = await buscarClientePorId(id)
        if (!cliente) return res.status(404).json({ mensagem: "cliente nao encontrado" })
        let compras = await historicoCompras(id)
        res.status(200).json({ cliente, compras, totalCompras: compras.length })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao buscar historico" }) }
})

app.get("/carrinho", verificarToken, (req, res) => {
    try { res.status(200).json(carrinhoService.obterCarrinho(req.usuario.id)) } 
    catch (erro) { res.status(500).json({ mensagem: "erro ao obter carrinho" }) }
})

app.post("/carrinho/adicionar", verificarToken, async (req, res) => {
    let { produto_id, quantidade } = req.body
    if (typeof produto_id !== "number" || produto_id <= 0) return res.status(400).json({ mensagem: "id do produto invalido" })
    quantidade = quantidade || 1
    
    try {
        let [produtos] = await conexao.query("select id, nome, preco, estoque from produtos where id = ?", [produto_id])
        if (produtos.length === 0) return res.status(404).json({ mensagem: "produto nao encontrado" })
        
        let produto = produtos[0]
        let carrinhoAtual = carrinhoService.obterCarrinho(req.usuario.id)
        let itemExistente = carrinhoAtual.itens.find(i => i.produto_id === produto_id)
        let quantidadeNoCarrinho = itemExistente ? itemExistente.quantidade : 0
        
        if (quantidadeNoCarrinho + quantidade > produto.estoque) {
            return res.status(400).json({ mensagem: `estoque insuficiente. disponivel: ${produto.estoque}` })
        }
        
        let carrinho = carrinhoService.adicionarItem(req.usuario.id, produto, quantidade)
        res.status(200).json({ mensagem: "produto adicionado ao carrinho", carrinho })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao adicionar produto" })
    }
})

app.delete("/carrinho/remover/:produtoId", verificarToken, (req, res) => {
    let produtoId = Number(req.params.produtoId)
    if (Number.isNaN(produtoId)) return res.status(400).json({ mensagem: "id do produto invalido" })
    try {
        res.status(200).json({ mensagem: "produto removido", carrinho: carrinhoService.removerItem(req.usuario.id, produtoId) })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao remover produto" }) }
})

app.put("/carrinho/atualizar", verificarToken, (req, res) => {
    let { produto_id, quantidade } = req.body
    if (typeof produto_id !== "number" || typeof quantidade !== "number") return res.status(400).json({ mensagem: "dados invalidos" })
    try {
        res.status(200).json({ mensagem: "quantidade atualizada", carrinho: carrinhoService.atualizarQuantidade(req.usuario.id, produto_id, quantidade) })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao atualizar quantidade" }) }
})

app.post("/carrinho/desconto", verificarToken, (req, res) => {
    let { desconto } = req.body
    if (typeof desconto !== "number" || desconto < 0) return res.status(400).json({ mensagem: "desconto invalido" })
    try {
        res.status(200).json({ mensagem: "desconto aplicado", carrinho: carrinhoService.aplicarDesconto(req.usuario.id, desconto) })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao aplicar desconto" }) }
})

app.delete("/carrinho/limpar", verificarToken, (req, res) => {
    try {
        res.status(200).json({ mensagem: "carrinho limpo", carrinho: carrinhoService.limparCarrinho(req.usuario.id) })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao limpar carrinho" }) }
})


app.post("/vendas/finalizar", verificarToken, async (req, res) => {
    const { cliente_id, forma_pagamento } = req.body
    try {
        const carrinho = carrinhoService.obterCarrinho(req.usuario.id)
        if (carrinho.itens.length === 0) return res.status(400).json({ mensagem: "o carrinho esta vazio" })

        const resultado = await finalizarVenda(req.usuario.id, cliente_id, forma_pagamento, carrinho.itens, carrinho.total)
        res.status(201).json({ mensagem: "venda finalizada com sucesso!", venda: resultado })
    } catch (erro) {
        res.status(400).json({ mensagem: erro.message || "erro ao processar venda" })
    }
})

app.get("/vendas", verificarToken, async (req, res) => {
    try {
        res.status(200).json(await listarVendasRecentes(20))
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar vendas" })
    }
})

app.get("/vendas/:id", verificarToken, async (req, res) => {
    const id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    try {
        const detalhes = await verDetalhesVenda(id)
        if (!detalhes) return res.status(404).json({ mensagem: "venda nao encontrada" })
        res.status(200).json(detalhes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar detalhes da venda" })
    }
})

app.post("/vendas/:id/pagar", verificarToken, async (req, res) => {
    let vendaId = Number(req.params.id)
    let { pagamentos, caixa_id } = req.body

    if (Number.isNaN(vendaId) || !Array.isArray(pagamentos) || pagamentos.length === 0) {
        return res.status(400).json({ mensagem: "dados de pagamento invalidos" })
    }

    try {
        let resultado = await processarPagamento(vendaId, pagamentos, caixa_id || null)
        res.status(200).json({
            mensagem: "pagamento processado com sucesso!",
            resumo: resultado
        })
    } catch (erro) {
        res.status(400).json({ mensagem: erro.message })
    }
})

app.get("/vendas/:id/pagamentos", verificarToken, async (req, res) => {
    let vendaId = Number(req.params.id)
    if (Number.isNaN(vendaId)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let pagamentos = await obterPagamentosVenda(vendaId)
        res.status(200).json(pagamentos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar pagamentos" })
    }
})

app.get("/vendas/:id/recibo", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let dados = await buscarDadosVenda(id)
        if (!dados) return res.status(404).json({ mensagem: "venda nao encontrada" })

        let recibo = gerarReciboTexto(dados)
        res.status(200).type("text/plain").send(recibo)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar recibo" })
    }
})

app.get("/vendas/:id/recibo/pdf", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let dados = await buscarDadosVenda(id)
        if (!dados) return res.status(404).json({ mensagem: "venda nao encontrada" })

        let pdfBuffer = await gerarReciboPDF(dados)
        
        res.setHeader("Content-Type", "application/pdf")
        res.setHeader("Content-Disposition", `attachment; filename=recibo-${dados.numero_venda}.pdf`)
        res.status(200).send(pdfBuffer)
    } catch (erro) {
        console.error("erro ao gerar pdf:", erro)
        res.status(500).json({ mensagem: "erro ao gerar recibo pdf" })
    }
})


app.post("/caixa/abrir", verificarToken, async (req, res) => {
    let { valor_inicial, observacoes } = req.body
    
    try {
        let caixaAberto = await verificarCaixaAberto(req.usuario.id)
        if (caixaAberto) {
            return res.status(400).json({ 
                mensagem: "ja existe um caixa aberto",
                caixa: caixaAberto
            })
        }
        
        let caixa = await abrirCaixa(req.usuario.id, valor_inicial || 0, observacoes)
        res.status(201).json({ mensagem: "caixa aberto com sucesso", caixa })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao abrir caixa" })
    }
})

app.post("/caixa/:id/fechar", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    let { valor_final, observacoes } = req.body
    
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    
    try {
        let caixa = await fecharCaixa(id, valor_final, observacoes)
        if (!caixa) return res.status(404).json({ mensagem: "caixa nao encontrado ou ja fechado" })
        
        res.status(200).json({ mensagem: "caixa fechado com sucesso", caixa })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao fechar caixa" })
    }
})

app.post("/caixa/:id/movimento", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    let { tipo, valor, descricao } = req.body
    
    if (Number.isNaN(id) || (tipo !== 'entrada' && tipo !== 'saida') || typeof valor !== 'number' || valor <= 0) {
        return res.status(400).json({ mensagem: "dados invalidos" })
    }
    
    try {
        let movimento = await adicionarMovimento(id, tipo, valor, descricao)
        res.status(201).json({ mensagem: "movimento adicionado", movimento })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao adicionar movimento" })
    }
})

app.get("/caixa", verificarToken, async (req, res) => {
    try {
        let somenteAbertos = req.query.abertos === 'true'
        let caixas = await listarCaixas(somenteAbertos)
        res.status(200).json(caixas)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar caixas" })
    }
})

app.get("/caixa/meu", verificarToken, async (req, res) => {
    try {
        let caixa = await verificarCaixaAberto(req.usuario.id)
        if (!caixa) return res.status(404).json({ mensagem: "nenhum caixa aberto" })
        
        let detalhes = await verDetalhesCaixa(caixa.id)
        res.status(200).json(detalhes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar caixa" })
    }
})

app.get("/caixa/:id", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    
    try {
        let caixa = await verDetalhesCaixa(id)
        if (!caixa) return res.status(404).json({ mensagem: "caixa nao encontrado" })
        res.status(200).json(caixa)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar caixa" })
    }
})

app.get("/relatorios/dashboard", verificarToken, async (req, res) => {
    try {
        let dashboard = await dashboardGeral()
        res.status(200).json(dashboard)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar dashboard" })
    }
})

app.get("/relatorios/vendas/periodo", verificarToken, async (req, res) => {
    let { inicio, fim } = req.query
    
    if (!inicio || !fim) {
        return res.status(400).json({ mensagem: "datas de inicio e fim sao obrigatorias" })
    }
    
    try {
        let vendas = await vendasPorPeriodo(inicio, fim)
        res.status(200).json(vendas)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

app.get("/relatorios/produtos/mais-vendidos", verificarToken, async (req, res) => {
    let limite = Number(req.query.limite) || 10
    
    try {
        let produtos = await produtosMaisVendidos(limite)
        res.status(200).json(produtos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

app.get("/relatorios/clientes/top", verificarToken, async (req, res) => {
    let limite = Number(req.query.limite) || 10
    
    try {
        let clientes = await clientesTop(limite)
        res.status(200).json(clientes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

app.get("/relatorios/pagamentos/metodos", verificarToken, async (req, res) => {
    try {
        let metodos = await metodosPagamento()
        res.status(200).json(metodos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

app.get("/relatorios/vendas/resumo-mensal", verificarToken, async (req, res) => {
    try {
        let resumo = await resumoMensal()
        res.status(200).json(resumo)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

app.get("/relatorios/estoque/baixo", verificarToken, async (req, res) => {
    try {
        let produtos = await produtosEstoqueBaixoRelatorio()
        res.status(200).json(produtos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

app.get("/relatorios/estoque/zerado", verificarToken, async (req, res) => {
    try {
        let produtos = await produtosSemEstoqueRelatorio()
        res.status(200).json(produtos)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})

app.get("/relatorios/vendas/categoria", verificarToken, async (req, res) => {
    try {
        let categorias = await vendasPorCategoria()
        res.status(200).json(categorias)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao gerar relatorio" })
    }
})


app.get("/niveis-acesso", verificarToken, async (req, res) => {
    try {
        let niveis = await listarNiveisAcesso()
        res.status(200).json(niveis)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar niveis" })
    }
})

app.get("/niveis-acesso/:id/permissoes", verificarToken, verificarPermissaoMiddleware('usuarios', 'gerir'), async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    
    try {
        let permissoes = await listarPermissoesNivel(id)
        res.status(200).json(permissoes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar permissoes" })
    }
})

app.put("/permissoes", verificarToken, verificarPermissaoMiddleware('usuarios', 'gerir'), async (req, res) => {
    let { nivel_acesso_id, modulo, acao, permitido } = req.body
    
    if (!nivel_acesso_id || !modulo || !acao) {
        return res.status(400).json({ mensagem: "dados invalidos" })
    }
    
    try {
        let atualizado = await atualizarPermissao(nivel_acesso_id, modulo, acao, permitido)
        
        if (!atualizado) {
            return res.status(404).json({ mensagem: "permissao nao encontrada" })
        }
        
        await registarLog(
            req.usuario.id,
            `atualizou permissao: ${modulo}.${acao}`,
            'permissoes',
            `nivel ${nivel_acesso_id}, permitido: ${permitido}`,
            req.ip,
            req.get('user-agent')
        )
        
        res.status(200).json({ mensagem: "permissao atualizada" })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar permissao" })
    }
})

app.put("/usuarios/:id/nivel", verificarToken, verificarPermissaoMiddleware('usuarios', 'gerir'), async (req, res) => {
    let usuarioId = Number(req.params.id)
    let { nivel_acesso_id } = req.body
    
    if (Number.isNaN(usuarioId) || !nivel_acesso_id) {
        return res.status(400).json({ mensagem: "dados invalidos" })
    }
    
    try {
        let atualizado = await alterarNivelAcesso(usuarioId, nivel_acesso_id)
        
        if (!atualizado) {
            return res.status(404).json({ mensagem: "utilizador nao encontrado" })
        }
        
        await registarLog(
            req.usuario.id,
            `alterou nivel de acesso do utilizador ${usuarioId}`,
            'usuarios',
            `novo nivel: ${nivel_acesso_id}`,
            req.ip,
            req.get('user-agent')
        )
        
        res.status(200).json({ mensagem: "nivel de acesso atualizado" })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao alterar nivel" })
    }
})

app.get("/logs", verificarToken, verificarPermissaoMiddleware('usuarios', 'gerir'), async (req, res) => {
    try {
        let filtros = {
            usuario_id: req.query.usuario_id ? Number(req.query.usuario_id) : null,
            modulo: req.query.modulo,
            data_inicio: req.query.data_inicio,
            data_fim: req.query.data_fim,
            limite: Number(req.query.limite) || 100
        }
        
        let logs = await listarLogs(filtros)
        res.status(200).json(logs)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar logs" })
    }
})


app.get("/promocoes", verificarToken, async (req, res) => {
    try {
        let promocoes = await listarPromocoes()
        res.status(200).json(promocoes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar promocoes" })
    }
})

app.get("/promocoes/ativas", verificarToken, async (req, res) => {
    try {
        let promocoes = await listarPromocoesAtivas()
        res.status(200).json(promocoes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar promocoes" })
    }
})

app.post("/promocoes", verificarToken, verificarAdmin, async (req, res) => {
    let dados = req.body
    
    if (!dados.nome || !dados.tipo || !dados.valor_desconto || !dados.data_inicio || !dados.data_fim) {
        return res.status(400).json({ mensagem: "dados obrigatorios faltando" })
    }

    try {
        let promocao = await criarPromocao(dados)
        res.status(201).json({ mensagem: "promocao criada", promocao })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao criar promocao" })
    }
})

app.put("/promocoes/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let atualizado = await atualizarPromocao(id, req.body)
        if (!atualizado) return res.status(404).json({ mensagem: "promocao nao encontrada" })
        res.status(200).json({ mensagem: "promocao atualizada" })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar promocao" })
    }
})

app.delete("/promocoes/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let eliminado = await eliminarPromocao(id)
        if (!eliminado) return res.status(404).json({ mensagem: "promocao nao encontrada" })
        res.status(200).json({ mensagem: "promocao eliminada" })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao eliminar promocao" })
    }
})

app.put("/promocoes/:id/toggle", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { ativa } = req.body

    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let atualizado = await togglePromocao(id, ativa)
        if (!atualizado) return res.status(404).json({ mensagem: "promocao nao encontrada" })
        res.status(200).json({ mensagem: `promocao ${ativa ? 'ativada' : 'desativada'}` })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar promocao" })
    }
})

app.post("/carrinho/calcular-desconto", verificarToken, async (req, res) => {
    try {
        let carrinho = carrinhoService.obterCarrinho(req.usuario.id)
        let resultado = await calcularDescontoCarrinho(carrinho.itens, carrinho.subtotal)
        
        res.status(200).json(resultado)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao calcular desconto" })
    }
})


app.post("/encomendas", verificarToken, async (req, res) => {
    let { cliente_id, observacoes, data_previsao } = req.body

    if (!cliente_id) {
        return res.status(400).json({ mensagem: "cliente_id e obrigatorio" })
    }

    try {
        let encomenda = await criarEncomenda(req.usuario.id, cliente_id, observacoes, data_previsao)
        res.status(201).json({ mensagem: "encomenda criada", encomenda })
    } catch (erro) {
        res.status(400).json({ mensagem: erro.message })
    }
})

app.get("/encomendas", verificarToken, async (req, res) => {
    try {
        let filtros = {
            estado: req.query.estado,
            cliente_id: req.query.cliente_id ? Number(req.query.cliente_id) : null,
            limite: Number(req.query.limite) || 50
        }
        let encomendas = await listarEncomendas(filtros)
        res.status(200).json(encomendas)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar encomendas" })
    }
})

app.get("/encomendas/estatisticas", verificarToken, async (req, res) => {
    try {
        let stats = await estatisticasEncomendas()
        res.status(200).json(stats)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar estatisticas" })
    }
})

app.get("/encomendas/cliente/:clienteId", verificarToken, async (req, res) => {
    let clienteId = Number(req.params.clienteId)
    if (Number.isNaN(clienteId)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let encomendas = await encomendasDoCliente(clienteId)
        res.status(200).json(encomendas)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar encomendas" })
    }
})

app.get("/encomendas/:id", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let encomenda = await verDetalhesEncomenda(id)
        if (!encomenda) return res.status(404).json({ mensagem: "encomenda nao encontrada" })
        res.status(200).json(encomenda)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar encomenda" })
    }
})

app.put("/encomendas/:id/estado", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    let { estado, observacoes } = req.body

    if (Number.isNaN(id) || !estado) {
        return res.status(400).json({ mensagem: "dados invalidos" })
    }

    try {
        let resultado = await atualizarEstado(id, estado, req.usuario.id, observacoes)
        res.status(200).json({ mensagem: "estado atualizado", resultado })
    } catch (erro) {
        res.status(400).json({ mensagem: erro.message })
    }
})

app.post("/encomendas/:id/cancelar", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    let { motivo } = req.body

    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    try {
        let resultado = await cancelarEncomenda(id, req.usuario.id, motivo)
        res.status(200).json({ mensagem: "encomenda cancelada", resultado })
    } catch (erro) {
        res.status(400).json({ mensagem: erro.message })
    }
})





const dashboardRoutes = require('./routes/dashboard')
app.use('/api/dashboard', dashboardRoutes)

app.listen(3000, () => {
    console.log("Servidor ligado na porta 3000")
})