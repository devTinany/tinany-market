const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const verificarPermissaoMiddleware = require("../middleware/permissao")
const { registarLog, alterarNivelAcesso } = require("../servicos/permissaoService")
const {
    criarUsuario,
    listarUsuarios,
    alterarUsuario,
    eliminarUsuario
} = require("../servicos/usuarioService")

const router = express.Router()

router.get("/", verificarToken, verificarAdmin, async (req, res) => {
    try {
        let usuarios = await listarUsuarios()
        res.status(200).json(usuarios)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar utilizadores" })
    }
})

router.post("/", verificarToken, verificarAdmin, async (req, res) => {
    let { nome, email, senha, tipo } = req.body
    if (typeof nome !== "string" || nome.trim() === "" || typeof email !== "string" || email.trim() === "" || typeof senha !== "string" || senha.length < 6) {
        return res.status(400).json({ mensagem: "dados do utilizador invalidos" })
    }

    tipo = tipo || "funcionario"
    if (tipo !== "admin" && tipo !== "funcionario") {
        return res.status(400).json({ mensagem: "dados do utilizador invalidos" })
    }

    try {
        let usuario = await criarUsuario(nome.trim(), email.trim(), senha, tipo)
        res.status(201).json(usuario)
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ mensagem: "email ja cadastrado" })
        }
        res.status(500).json({ mensagem: "erro ao criar utilizador" })
    }
})

router.put("/:id", verificarToken, verificarAdmin, async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })

    let { nome, email, senha, tipo } = req.body
    if (typeof nome !== "string" || nome.trim() === "" || typeof email !== "string" || email.trim() === "" || (tipo !== "admin" && tipo !== "funcionario")) {
        return res.status(400).json({ mensagem: "dados do utilizador invalidos" })
    }
    if (senha && (typeof senha !== "string" || senha.length < 6)) {
        return res.status(400).json({ mensagem: "a senha deve ter pelo menos 6 caracteres" })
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

router.delete("/:id", verificarToken, verificarAdmin, async (req, res) => {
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

router.put("/:id/nivel", verificarToken, verificarAdmin, verificarPermissaoMiddleware('usuarios', 'gerir'), async (req, res) => {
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

module.exports = router
