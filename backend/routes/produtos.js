const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const auditoria = require("../middleware/auditoria")
const avisarDepois = require("../middleware/avisar")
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
    listarHistorico
} = require("../servicos/produtoService")

const { taxas } = require("../servicos/ivaService")
const { preverStock } = require("../servicos/previsaoService")
const validades = require("../servicos/validadeService")
const importar = require("../servicos/importarService")
const { responderErro } = require("../servicos/erros")
const rotasImagem = require("./imagens")

const router = express.Router()

// so o admin ve o preco de custo
function esconderCusto(req, produtos) {
    if (req.usuario.tipo === "admin") return produtos
    return produtos.map(({ preco_custo, ...resto }) => resto)
}

const idOuNulo = (v) => v === null || (Number.isInteger(v) && v > 0)
const inteiro = (v) => Number.isInteger(v) && v >= 0 && v <= 1000000000
const valor = (v) => typeof v === "number" && v >= 0 && v < 100000000

const dataValida = (v) => typeof v === "string" && /^20\d{2}-\d{2}-\d{2}$/.test(v) && new Date(v + "T00:00Z").toJSON()?.startsWith(v)

const codigoValido = (v) => typeof v === "string" && /^[A-Za-z0-9-]{4,30}$/.test(v)

// devolve so os campos enviados, ou null se algum estiver errado
function lerProduto(corpo) {
    let { nome, codigo_barras, preco, preco_custo, iva, estoque, estoque_minimo, categoria_id, fornecedor_id } = corpo || {}

    if (typeof nome !== "string" || nome.trim() === "" || nome.trim().length > 150) return null
    if (codigo_barras && !codigoValido(codigo_barras)) return null
    if (codigo_barras === "") codigo_barras = null
    if (!valor(preco) || preco === 0) return null
    if (preco_custo !== undefined && preco_custo !== null && !valor(preco_custo)) return null
    if (iva !== undefined && iva !== null && !taxas.includes(iva)) return null
    if (estoque !== undefined && !inteiro(estoque)) return null
    if (estoque_minimo !== undefined && !inteiro(estoque_minimo)) return null
    if (categoria_id !== undefined && !idOuNulo(categoria_id)) return null
    if (fornecedor_id !== undefined && !idOuNulo(fornecedor_id)) return null

    let dados = { nome: nome.trim(), codigo_barras, preco, preco_custo, iva, estoque, estoque_minimo, categoria_id, fornecedor_id }
    return Object.fromEntries(Object.entries(dados).filter(([, v]) => v !== undefined))
}

const dadosMaus = (corpo) => corpo?.codigo_barras && !codigoValido(corpo.codigo_barras)
    ? "o código de barras deve ter entre 4 e 30 letras ou números"
    : "dados do produto inválidos"

// uma linha do ficheiro excel; diz o que esta mal para a pessoa saber o que corrigir
function lerLinha(linha) {
    let { nome, codigo_barras, preco, preco_custo, iva, estoque, estoque_minimo, categoria, fornecedor } = linha || {}
    let nomeCerto = (v, max) => v === undefined || (typeof v === "string" && v.trim() !== "" && v.trim().length <= max)
    if (!nome || !nomeCerto(nome, 150)) return { erro: "falta o nome, ou tem mais de 150 letras" }
    if (codigo_barras && !codigoValido(codigo_barras)) return { erro: "o código de barras deve ter entre 4 e 30 letras ou números" }
    if (!valor(preco) || preco === 0) return { erro: "o preço de venda está em falta ou errado" }
    if (preco_custo !== undefined && !valor(preco_custo)) return { erro: "o preço de custo está errado" }
    if (iva !== undefined && !taxas.includes(iva)) return { erro: "o IVA tem de ser 14, 7, 5 ou 0" }
    if (estoque !== undefined && !inteiro(estoque)) return { erro: "o stock tem de ser um número inteiro" }
    if (estoque_minimo !== undefined && !inteiro(estoque_minimo)) return { erro: "o stock mínimo tem de ser um número inteiro" }
    if (!nomeCerto(categoria, 100)) return { erro: "a categoria tem mais de 100 letras" }
    if (!nomeCerto(fornecedor, 150)) return { erro: "o fornecedor tem mais de 150 letras" }

    let dados = { nome: nome.trim(), codigo_barras: codigo_barras || undefined, preco, preco_custo, iva, estoque, estoque_minimo, categoria: categoria?.trim(), fornecedor: fornecedor?.trim() }
    return Object.fromEntries(Object.entries(dados).filter(([, v]) => v !== undefined))
}

function erroProduto(res, erro, mensagem) {
    if (erro.code === "ER_NO_REFERENCED_ROW_2") return res.status(400).json({ mensagem: "categoria ou fornecedor não existe" })
    if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ mensagem: "já existe um produto com esse código de barras" })
    if (erro.code === "PRODUTO_EM_USO") return res.status(409).json({ mensagem: erro.message })
    console.error(mensagem + ":", erro)
    res.status(500).json({ mensagem })
}

router.get("/", verificarToken, async (req, res) => {
    try {
        let produtos = await carregarProdutos()
        res.status(200).json(esconderCusto(req, produtos))
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar produtos" })
    }
})

router.post("/", avisarDepois("stock"), verificarToken, verificarAdmin, auditoria("produtos", "criar"), async (req, res) => {
    let dados = lerProduto(req.body)
    let validade = req.body?.validade || undefined
    if (!dados || dados.estoque === undefined) return res.status(400).json({ mensagem: dadosMaus(req.body) })
    if (validade && !dataValida(validade)) return res.status(400).json({ mensagem: "data de validade inválida" })

    try {
        let produto = await criarProduto({ estoque_minimo: 5, ...dados, validade }, req.usuario.id)
        res.status(201).json({ mensagem: "produto criado com sucesso", produto })
    } catch (erro) {
        erroProduto(res, erro, "erro ao criar produto")
    }
})

router.put("/:id", avisarDepois("stock"), verificarToken, verificarAdmin, auditoria("produtos", "editar"), async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id inválido" })

    let dados = lerProduto(req.body)
    if (!dados) return res.status(400).json({ mensagem: dadosMaus(req.body) })

    try {
        let produto = await alterarProduto(id, dados, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "produto não encontrado" })
        res.status(200).json({ mensagem: "produto atualizado com sucesso", produto })
    } catch (erro) {
        erroProduto(res, erro, "erro ao alterar produto")
    }
})

router.delete("/:id", avisarDepois("stock"), verificarToken, verificarAdmin, auditoria("produtos", "apagar"), async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id inválido" })

    try {
        let eliminado = await eliminarProduto(id)
        if (!eliminado) return res.status(404).json({ mensagem: "produto não encontrado" })
        res.json({ mensagem: "produto eliminado com sucesso" })
    } catch (erro) {
        erroProduto(res, erro, "erro ao eliminar produto")
    }
})

router.get("/pesquisar", verificarToken, async (req, res) => {
    try {
        let filtros = req.query
        let pagina = Math.max(1, Math.floor(Number(filtros.pagina)) || 1)
        let limite = Math.min(100, Math.max(1, Math.floor(Number(filtros.limite)) || 10))
        let produtos = esconderCusto(req, await pesquisarProdutos(filtros, pagina, limite))
        let total = await contarProdutos(filtros)

        res.status(200).json({ produtos, total, pagina, limite, totalPaginas: Math.ceil(total / limite) })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao pesquisar produtos" })
    }
})

router.get("/sem-estoque", verificarToken, async (req, res) => {
    try {
        res.status(200).json(esconderCusto(req, await produtosSemEstoque()))
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar produtos sem estoque" })
    }
})

router.get("/estoque-baixo", verificarToken, async (req, res) => {
    try {
        res.status(200).json(esconderCusto(req, await produtosEstoqueBaixo()))
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar produtos com estoque baixo" })
    }
})

// quando acaba cada produto e quanto comprar, pelas vendas das ultimas semanas
router.get("/previsao", verificarToken, async (req, res) => {
    let cobertura = req.query.cobertura === undefined ? 14 : Number(req.query.cobertura)
    if (!Number.isInteger(cobertura) || cobertura < 1 || cobertura > 90) return res.status(400).json({ mensagem: "dias de cobertura inválidos" })
    let so = req.query.so === "comprar" ? "comprar" : ""
    try {
        res.status(200).json(await preverStock({ cobertura, so, verCusto: req.usuario.tipo === "admin" }))
    } catch (erro) {
        console.error("erro na previsão de stock:", erro)
        res.status(500).json({ mensagem: "erro ao calcular a previsão de stock" })
    }
})

// ate 200 linhas de cada vez; com experimentar so diz o que ia acontecer
router.post("/importar", avisarDepois("stock"), verificarToken, verificarAdmin, async (req, res) => {
    let { produtos, experimentar } = req.body || {}
    if (!Array.isArray(produtos) || produtos.length === 0 || produtos.length > importar.LINHAS) {
        return res.status(400).json({ mensagem: "dados inválidos" })
    }
    try {
        let linhas = await importar.importarProdutos(produtos.map(lerLinha), { experimentar: experimentar === true, usuarioId: req.usuario.id, ip: req.ip })
        res.status(200).json({ linhas })
    } catch (erro) {
        responderErro(res, erro, "erro ao importar os produtos")
    }
})

// o que acaba o prazo nos proximos dias, ou ja acabou
router.get("/validades", verificarToken, async (req, res) => {
    let dias = req.query.dias === undefined ? validades.DIAS_AVISO : Number(req.query.dias)
    if (!Number.isInteger(dias) || dias < 0 || dias > 365) return res.status(400).json({ mensagem: "dados inválidos" })
    try {
        res.status(200).json(await validades.listarAVencer(dias))
    } catch (erro) {
        responderErro(res, erro, "erro ao ver as validades")
    }
})

const lerIds = (req, res, next) => {
    let ids = [req.params.id, req.params.validadeId ?? 1].map(Number)
    if (!ids.every(n => Number.isInteger(n) && n > 0)) return res.status(400).json({ mensagem: "id inválido" })
    next()
}

router.get("/:id/validades", verificarToken, lerIds, async (req, res) => {
    try {
        res.status(200).json(await validades.validadesDoProduto(Number(req.params.id)))
    } catch (erro) {
        responderErro(res, erro, "erro ao ver as validades")
    }
})

router.post("/:id/validades", avisarDepois("stock"), verificarToken, verificarAdmin, lerIds, async (req, res) => {
    let { quantidade, validade } = req.body || {}
    if (!inteiro(quantidade) || quantidade === 0) return res.status(400).json({ mensagem: "quantidade inválida" })
    if (!dataValida(validade)) return res.status(400).json({ mensagem: "data de validade inválida" })
    try {
        await validades.marcarValidade(Number(req.params.id), quantidade, validade)
        res.status(201).json({ mensagem: "validade guardada" })
    } catch (erro) {
        responderErro(res, erro, "erro ao guardar a validade")
    }
})

router.post("/:id/validades/:validadeId/retirar", avisarDepois("stock"), verificarToken, verificarAdmin, lerIds, auditoria("produtos", "fora de validade"), async (req, res) => {
    try {
        res.status(200).json(await validades.retirarLote(Number(req.params.id), Number(req.params.validadeId), req.usuario.id))
    } catch (erro) {
        responderErro(res, erro, "erro ao retirar do stock")
    }
})

router.delete("/:id/validades/:validadeId", avisarDepois("stock"), verificarToken, verificarAdmin, lerIds, async (req, res) => {
    try {
        let apagada = await validades.apagarLote(Number(req.params.id), Number(req.params.validadeId))
        if (!apagada) return res.status(404).json({ mensagem: "essa validade já não existe" })
        res.status(200).json({ mensagem: "validade apagada" })
    } catch (erro) {
        responderErro(res, erro, "erro ao apagar a validade")
    }
})

router.put("/:id/estoque-minimo", avisarDepois("stock"), verificarToken, verificarAdmin, auditoria("produtos", "editar"), async (req, res) => {
    let id = Number(req.params.id)
    let { estoqueMinimo } = req.body
    if (Number.isNaN(id) || !inteiro(estoqueMinimo)) {
        return res.status(400).json({ mensagem: "dados inválidos" })
    }
    try {
        let produto = await definirEstoqueMinimo(id, estoqueMinimo)
        if (produto === null) return res.status(404).json({ mensagem: "produto não encontrado" })
        res.status(200).json({ mensagem: "estoque mínimo atualizado", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar estoque mínimo" })
    }
})

router.post("/:id/entrada", avisarDepois("stock"), verificarToken, verificarAdmin, auditoria("produtos", "entrada de stock"), async (req, res) => {
    let id = Number(req.params.id)
    let { quantidade, motivo, validade } = req.body
    if (Number.isNaN(id) || !inteiro(quantidade) || quantidade === 0) return res.status(400).json({ mensagem: "dados inválidos" })
    if (validade && !dataValida(validade)) return res.status(400).json({ mensagem: "data de validade inválida" })

    try {
        let produto = await entradaEstoque(id, quantidade, motivo, req.usuario.id, validade)
        if (produto === null) return res.status(404).json({ mensagem: "produto não encontrado" })
        res.status(200).json({ mensagem: "estoque atualizado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar estoque" })
    }
})

router.post("/:id/saida", avisarDepois("stock"), verificarToken, verificarAdmin, auditoria("produtos", "saída de stock"), async (req, res) => {
    let id = Number(req.params.id)
    let { quantidade, motivo } = req.body
    if (Number.isNaN(id) || !inteiro(quantidade) || quantidade === 0) return res.status(400).json({ mensagem: "dados inválidos" })

    try {
        let produto = await saidaEstoque(id, quantidade, motivo, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "produto não encontrado ou estoque insuficiente" })
        res.status(200).json({ mensagem: "estoque atualizado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao atualizar estoque" })
    }
})

router.post("/:id/ajuste", avisarDepois("stock"), verificarToken, verificarAdmin, auditoria("produtos", "acerto de stock"), async (req, res) => {
    let id = Number(req.params.id)
    let { quantidadeFinal, motivo } = req.body
    if (Number.isNaN(id) || !inteiro(quantidadeFinal)) return res.status(400).json({ mensagem: "dados inválidos" })

    try {
        let produto = await ajusteEstoque(id, quantidadeFinal, motivo, req.usuario.id)
        if (produto === null) return res.status(404).json({ mensagem: "produto não encontrado" })
        res.status(200).json({ mensagem: "estoque ajustado com sucesso", produto })
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao ajustar estoque" })
    }
})

router.get("/:id/historico", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id inválido" })
    try {
        res.status(200).json(await listarHistorico(id))
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar histórico" })
    }
})

rotasImagem(router, "produtos")

module.exports = router
