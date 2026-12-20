const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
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

router.get("/", verificarToken, async (req, res) => {
    try { res.status(200).json(await listarClientes()) } 
    catch (erro) { res.status(500).json({ mensagem: "erro ao listar clientes" }) }
})

router.get("/pesquisar", verificarToken, async (req, res) => {
    try {
        let termo = req.query.termo || ""
        if (termo.trim() === "") return res.status(400).json({ mensagem: "termo de pesquisa vazio" })
        res.status(200).json(await pesquisarClientes(termo.trim()))
    } catch (erro) { res.status(500).json({ mensagem: "erro ao pesquisar" }) }
})

router.get("/:id", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    try {
        let cliente = await buscarClientePorId(id)
        if (!cliente) return res.status(404).json({ mensagem: "cliente nao encontrado" })
        res.status(200).json(cliente)
    } catch (erro) { res.status(500).json({ mensagem: "erro ao buscar cliente" }) }
})

router.post("/", verificarToken, async (req, res) => {
    let { nome, telefone, email, endereco, nif } = req.body
    if (typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "nome e obrigatorio" })
    try {
        let cliente = await criarCliente(nome.trim(), telefone, email, endereco, nif)
        res.status(201).json({ mensagem: "cliente cadastrado com sucesso", cliente })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao criar cliente" }) }
})

router.put("/:id", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    let { nome, telefone, email, endereco, nif } = req.body
    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "dados invalidos" })
    try {
        let cliente = await alterarCliente(id, nome.trim(), telefone, email, endereco, nif)
        if (!cliente) return res.status(404).json({ mensagem: "cliente nao encontrado" })
        res.status(200).json({ mensagem: "cliente atualizado com sucesso", cliente })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao atualizar cliente" }) }
})

router.delete("/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    try {
        let eliminado = await eliminarCliente(id)
        if (!eliminado) return res.status(404).json({ mensagem: "cliente nao encontrado" })
        res.status(200).json({ mensagem: "cliente eliminado com sucesso" })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao eliminar cliente" }) }
})

router.get("/:id/historico", verificarToken, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    try {
        let cliente = await buscarClientePorId(id)
        if (!cliente) return res.status(404).json({ mensagem: "cliente nao encontrado" })
        let compras = await historicoCompras(id)
        res.status(200).json({ cliente, compras, totalCompras: compras.length })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao buscar historico" }) }
})

module.exports = router
