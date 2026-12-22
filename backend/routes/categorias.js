const express = require("express")
const conexao = require("../database/conexao")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const auditoria = require("../middleware/auditoria")
const {
    listarCategorias,
    criarCategoria,
    alterarCategoria,
    eliminarCategoria,
    contarProdutosPorCategoria
} = require("../servicos/categoriaService")

const rotasImagem = require("./imagens")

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

router.post("/", verificarToken, verificarAdmin, auditoria("categorias", "criar"), async (req, res) => {
    let { nome, descricao } = req.body
    if (typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "nome é obrigatório" })
    try {
        res.status(201).json(await criarCategoria(nome.trim(), descricao))
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ mensagem: "categoria já existe" })
        res.status(500).json({ mensagem: "erro ao criar categoria" })
    }
})

router.put("/:id", verificarToken, verificarAdmin, auditoria("categorias", "editar"), async (req, res) => {
    let id = Number(req.params.id)
    let { nome, descricao } = req.body
    if (Number.isNaN(id) || typeof nome !== "string" || nome.trim() === "") return res.status(400).json({ mensagem: "dados inválidos" })
    try {
        let categoria = await alterarCategoria(id, nome.trim(), descricao)
        if (!categoria) return res.status(404).json({ mensagem: "categoria não encontrada" })
        res.status(200).json(categoria)
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ mensagem: "categoria já existe" })
        res.status(500).json({ mensagem: "erro ao atualizar categoria" })
    }
})

router.delete("/:id", verificarToken, verificarAdmin, auditoria("categorias", "apagar"), async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id inválido" })
    try {
        let totalProdutos = await contarProdutosPorCategoria(id)
        if (totalProdutos > 0) return res.status(400).json({ mensagem: `não é possível eliminar. existem ${totalProdutos} produtos nesta categoria.` })
        
        let eliminado = await eliminarCategoria(id)
        if (!eliminado) return res.status(404).json({ mensagem: "categoria não encontrada" })
        res.status(200).json({ mensagem: "categoria eliminada com sucesso" })
    } catch (erro) { res.status(500).json({ mensagem: "erro ao eliminar categoria" }) }
})

rotasImagem(router, "categorias")

module.exports = router
