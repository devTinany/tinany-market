const express = require("express")
const verificarToken = require("../middleware/auth")
const permissao = require("../middleware/permissao")
const auditoria = require("../middleware/auditoria")
const avisarDepois = require("../middleware/avisar")
const { responderErro } = require("../servicos/erros")
const {
    listarClientes,
    buscarClientePorId,
    criarCliente,
    alterarCliente,
    eliminarCliente,
    historicoCompras,
    pesquisarClientes
} = require("../servicos/clienteService")

const router = express.Router()

router.use(verificarToken)

const tamanhos = { nome: 150, telefone: 20, email: 100, endereco: 255, nif: 20 }

// devolve { dados } ou { erro }; os campos vazios ficam a null
function lerCliente(corpo) {
    let dados = {}
    for (let [campo, maximo] of Object.entries(tamanhos)) {
        let valor = corpo?.[campo] ?? ""
        if (typeof valor !== "string" || valor.trim().length > maximo) return { erro: `${campo} inválido` }
        dados[campo] = valor.trim() || null
    }
    if (!dados.nome) return { erro: "o nome é obrigatório" }
    if (dados.email && !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(dados.email)) return { erro: "email inválido" }
    return { dados }
}

router.param("id", (req, res, next, id) => {
    req.clienteId = Number(id)
    if (!Number.isInteger(req.clienteId) || req.clienteId <= 0) return res.status(400).json({ mensagem: "id inválido" })
    next()
})

router.get("/", permissao("clientes", "ver"), async (req, res) => {
    try {
        res.status(200).json(await listarClientes())
    } catch (erro) {
        responderErro(res, erro, "erro ao listar clientes")
    }
})

router.get("/pesquisar", permissao("clientes", "ver"), async (req, res) => {
    let termo = typeof req.query.termo === "string" ? req.query.termo.trim() : ""
    let pagina = Math.max(1, Math.floor(Number(req.query.pagina)) || 1)
    let limite = Math.min(100, Math.max(1, Math.floor(Number(req.query.limite)) || 10))
    try {
        res.status(200).json(await pesquisarClientes(termo, pagina, limite))
    } catch (erro) {
        responderErro(res, erro, "erro ao pesquisar clientes")
    }
})

router.get("/:id", permissao("clientes", "ver"), async (req, res) => {
    try {
        let cliente = await buscarClientePorId(req.clienteId)
        if (!cliente) return res.status(404).json({ mensagem: "cliente não encontrado" })
        res.status(200).json(cliente)
    } catch (erro) {
        responderErro(res, erro, "erro ao buscar cliente")
    }
})

router.get("/:id/historico", permissao("clientes", "ver"), async (req, res) => {
    try {
        let cliente = await buscarClientePorId(req.clienteId)
        if (!cliente) return res.status(404).json({ mensagem: "cliente não encontrado" })
        let compras = await historicoCompras(req.clienteId)
        res.status(200).json({ cliente, compras, totalCompras: compras.length })
    } catch (erro) {
        responderErro(res, erro, "erro ao buscar histórico")
    }
})

router.post("/", avisarDepois("clientes"), permissao("clientes", "criar"), auditoria("clientes", "criar"), async (req, res) => {
    let { dados, erro } = lerCliente(req.body)
    if (erro) return res.status(400).json({ mensagem: erro })
    try {
        res.status(201).json({ mensagem: "cliente criado com sucesso", cliente: await criarCliente(dados) })
    } catch (erro) {
        responderErro(res, erro, "erro ao criar cliente")
    }
})

router.put("/:id", permissao("clientes", "editar"), auditoria("clientes", "editar"), async (req, res) => {
    let { dados, erro } = lerCliente(req.body)
    if (erro) return res.status(400).json({ mensagem: erro })
    try {
        let cliente = await alterarCliente(req.clienteId, dados)
        if (!cliente) return res.status(404).json({ mensagem: "cliente não encontrado" })
        res.status(200).json({ mensagem: "cliente atualizado com sucesso", cliente })
    } catch (erro) {
        responderErro(res, erro, "erro ao atualizar cliente")
    }
})

router.delete("/:id", avisarDepois("clientes"), permissao("clientes", "eliminar"), auditoria("clientes", "apagar"), async (req, res) => {
    try {
        let eliminado = await eliminarCliente(req.clienteId)
        if (!eliminado) return res.status(404).json({ mensagem: "cliente não encontrado" })
        res.status(200).json({ mensagem: "cliente eliminado com sucesso" })
    } catch (erro) {
        responderErro(res, erro, "erro ao eliminar cliente")
    }
})

module.exports = router
