const express = require("express")
const conexao = require("../database/conexao")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const {
    listarCategorias,
    criarCategoria,
    alterarCategoria,
    eliminarCategoria,
    contarProdutosPorCategoria
} = require("../servicos/categoriaService")

const router = express.Router()

router.get("/", verificarToken, async (req, res) => {
    try { res.status(200).json(await listarCategorias()) } 
    catch (erro) { res.status(500).json({ mensagem: "erro ao listar categorias" }) }
})

router.get("/lista", verificarToken, async (req, res) => {
    try {
        let [categorias] = await conexao.query("select id, nome from categorias order by nome asc")
        res.json(categorias)
    } catch (erro) { res.status(500).json({ mensagem: "erro" }) }
})

router.post("/", verificarToken, verificarAdmin, async (req, res) => {
    let { nome, descricao } = req.body
    if (typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "nome e obrigatorio" })
    try {
        res.status(201).json(await criarCategoria(nome.trim(), descricao))
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ mensagem: "categoria ja existe" })
        res.status(500).json({ mensagem: "erro ao criar categoria" })
    }
})

router.put("/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    let { nome, descricao } = req.body
    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "dados invalidos" })
    try {
        let categoria = await alterarCategoria(id, nome.trim(), descricao)
        if (!categoria) return res.status(404).json({ mensagem: "categoria nao encontrada" })
        res.status(200).json(categoria)
    } catch (erro) { res.status(500).json({ mensagem: "erro ao atualizar categoria" }) }
})

router.delete("/:id", verificarToken, verificarAdmin, async (req, res) => {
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

module.exports = router
