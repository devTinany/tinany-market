const express = require("express")
const verificarToken = require("../middleware/auth")
const {
    abrirCaixa,
    fecharCaixa,
    adicionarMovimento,
    listarCaixas,
    verDetalhesCaixa,
    verificarCaixaAberto
} = require("../servicos/caixaService")

const router = express.Router()

router.post("/abrir", verificarToken, async (req, res) => {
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

router.post("/:id/fechar", verificarToken, async (req, res) => {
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

router.post("/:id/movimento", verificarToken, async (req, res) => {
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

router.get("/", verificarToken, async (req, res) => {
    try {
        let somenteAbertos = req.query.abertos === 'true'
        let caixas = await listarCaixas(somenteAbertos)
        res.status(200).json(caixas)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao listar caixas" })
    }
})

router.get("/meu", verificarToken, async (req, res) => {
    try {
        let caixa = await verificarCaixaAberto(req.usuario.id)
        if (!caixa) return res.status(404).json({ mensagem: "nenhum caixa aberto" })
        
        let detalhes = await verDetalhesCaixa(caixa.id)
        res.status(200).json(detalhes)
    } catch (erro) {
        res.status(500).json({ mensagem: "erro ao buscar caixa" })
    }
})

router.get("/:id", verificarToken, async (req, res) => {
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

module.exports = router
