const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const verificarPermissaoMiddleware = require("../middleware/permissao")
const auditoria = require("../middleware/auditoria")
const {
    listarPermissoesNivel,
    minhasPermissoes,
    listarNiveisAcesso,
    atualizarPermissao,
    registarLog,
    listarLogs
} = require("../servicos/permissaoService")

const router = express.Router()

router.get("/minhas-permissoes", verificarToken, async (req, res) => {
    try {
        res.status(200).json(await minhasPermissoes(req.usuario.id))
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar permissoes" })
    }
})

router.get("/niveis-acesso", verificarToken, async (req, res) => {
    try {
        let niveis = await listarNiveisAcesso()
        res.status(200).json(niveis)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar niveis" })
    }
})

router.get("/niveis-acesso/:id/permissoes", verificarToken, verificarAdmin, verificarPermissaoMiddleware('usuarios', 'gerir'), async (req, res) => {
    let id = Number(req.params.id)
    if (Number.isNaN(id)) return res.status(400).json({ mensagem: "id invalido" })
    
    try {
        let permissoes = await listarPermissoesNivel(id)
        res.status(200).json(permissoes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar permissoes" })
    }
})

// a permissao e achada pelo nivel, modulo e acao
const umaPermissao = (req) => ({ nivel_acesso_id: req.body?.nivel_acesso_id, modulo: req.body?.modulo, acao: req.body?.acao })

router.put("/permissoes", verificarToken, verificarAdmin, verificarPermissaoMiddleware('usuarios', 'gerir'), auditoria("permissoes", "editar", { onde: umaPermissao }), async (req, res) => {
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

router.get("/logs", verificarToken, verificarAdmin, verificarPermissaoMiddleware('usuarios', 'gerir'), async (req, res) => {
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

module.exports = router
