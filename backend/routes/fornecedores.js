const express = require("express")
const conexao = require("../database/conexao")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const {
    listarFornecedores,
    criarFornecedor,
    alterarFornecedor,
    eliminarFornecedor
} = require("../servicos/fornecedorService")

const router = express.Router()

router.get("/", verificarToken, async (req, res) => {
    try { res.json(await listarFornecedores()) } 
    catch (e) { res.status(500).json({ mensagem: "erro" }) }
})

router.get("/lista", verificarToken, async (req, res) => {
    try {
        let [fornecedores] = await conexao.query("select id, nome from fornecedores order by nome asc")
        res.json(fornecedores)
    } catch (erro) { res.status(500).json({ mensagem: "erro" }) }
})

router.post("/", verificarToken, verificarAdmin, async (req, res) => {
    try {
        res.status(201).json(await criarFornecedor(req.body.nome, req.body.contacto, req.body.email))
    } catch (e) { res.status(500).json({ mensagem: "erro ao criar" }) }
})

router.put("/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { nome, contacto, email } = req.body
    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "dados invalidos" })
    try {
        let fornecedor = await alterarFornecedor(id, nome.trim(), contacto, email)
        if (!fornecedor) return res.status(404).json({ mensagem: "fornecedor nao encontrado" })
        res.status(200).json({ mensagem: "fornecedor atualizado com sucesso", fornecedor })
    } catch (e) { res.status(500).json({ mensagem: "erro ao atualizar fornecedor" }) }
})

router.delete("/:id", verificarToken, verificarAdmin, async (req, res) => {
    try {
        await eliminarFornecedor(req.params.id)
        res.json({ mensagem: "eliminado" })
    } catch (e) { res.status(400).json({ mensagem: e.message }) }
})

module.exports = router
