const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const { responderErro } = require("../servicos/erros")
const { texto } = require("../servicos/validar")
const chat = require("../servicos/chatService")

const router = express.Router()

// cada pessoa so chega as conversas de que faz parte
router.use(verificarToken)

const inteiro = (v) => Number.isInteger(v) && v > 0 && v <= 2147483647

router.param("id", (req, res, next, id) => {
    req.conversaId = Number(id)
    if (!inteiro(req.conversaId)) return res.status(400).json({ mensagem: "ID inválido" })
    next()
})

function lerEquipa(corpo) {
    let nome = texto(corpo?.nome)
    let membros = corpo?.membros
    if (!nome || nome.length > 60) return { erro: "escreve um nome até 60 caracteres" }
    if (!Array.isArray(membros) || membros.length === 0 || membros.length > 500 || !membros.every(inteiro)) {
        return { erro: "escolhe pelo menos uma pessoa" }
    }
    return { nome, membros }
}

router.get("/", async (req, res) => {
    try {
        res.status(200).json(await chat.listarChats(req.usuario.id))
    } catch (erro) {
        responderErro(res, erro, "erro ao listar as conversas")
    }
})

router.get("/pessoas", async (req, res) => {
    try {
        res.status(200).json(await chat.listarPessoas(req.usuario.id))
    } catch (erro) {
        responderErro(res, erro, "erro ao listar as pessoas")
    }
})

router.get("/pesquisa", async (req, res) => {
    let termo = texto(req.query.termo)
    if (termo.length < 2 || termo.length > 100) return res.status(400).json({ mensagem: "escreve entre 2 e 100 letras" })
    try {
        res.status(200).json(await chat.pesquisarMensagens(req.usuario.id, termo))
    } catch (erro) {
        responderErro(res, erro, "erro ao pesquisar mensagens")
    }
})

router.get("/anexos/:id", async (req, res) => {
    try {
        let { anexo, anexo_nome } = await chat.lerAnexo(req.conversaId, req.usuario.id)
        res.set({ "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=3600" })
        res.download(anexo, anexo_nome, { root: chat.pastaAnexos }, (erro) => {
            if (erro && !res.headersSent) res.status(404).json({ mensagem: "ficheiro não encontrado" })
        })
    } catch (erro) {
        responderErro(res, erro, "erro ao abrir o ficheiro")
    }
})

router.post("/pessoal", async (req, res) => {
    let usuarioId = req.body?.usuario_id
    if (!inteiro(usuarioId)) return res.status(400).json({ mensagem: "escolhe uma pessoa" })
    try {
        res.status(200).json({ id: await chat.abrirPessoal(req.usuario.id, usuarioId) })
    } catch (erro) {
        responderErro(res, erro, "erro ao abrir a conversa")
    }
})

router.post("/equipas", verificarAdmin, async (req, res) => {
    let { erro, nome, membros } = lerEquipa(req.body)
    if (erro) return res.status(400).json({ mensagem: erro })
    try {
        res.status(201).json({ id: await chat.criarEquipa(req.usuario.id, nome, membros) })
    } catch (erro) {
        responderErro(res, erro, "erro ao criar a equipa")
    }
})

router.put("/equipas/:id", verificarAdmin, async (req, res) => {
    let { erro, nome, membros } = lerEquipa(req.body)
    if (erro) return res.status(400).json({ mensagem: erro })
    try {
        await chat.alterarEquipa(req.conversaId, req.usuario.id, nome, membros)
        res.status(200).json({ mensagem: "equipa guardada" })
    } catch (erro) {
        responderErro(res, erro, "erro ao guardar a equipa")
    }
})

router.delete("/equipas/:id", verificarAdmin, async (req, res) => {
    try {
        await chat.eliminarEquipa(req.conversaId, req.usuario.id)
        res.status(200).json({ mensagem: "equipa eliminada" })
    } catch (erro) {
        responderErro(res, erro, "erro ao eliminar a equipa")
    }
})

router.get("/:id/mensagens", async (req, res) => {
    let antes = Number(req.query.antes) || null
    let desde = Number(req.query.desde) || null
    if ((antes && !inteiro(antes)) || (desde && !inteiro(desde))) return res.status(400).json({ mensagem: "dados inválidos" })
    try {
        res.status(200).json(await chat.verMensagens(req.conversaId, req.usuario.id, { antes, desde }))
    } catch (erro) {
        responderErro(res, erro, "erro ao buscar mensagens")
    }
})

router.post("/:id/mensagens", async (req, res) => {
    let escrito = texto(req.body?.texto)
    if (!escrito) return res.status(400).json({ mensagem: "escreve uma mensagem" })
    if (escrito.length > 2000) return res.status(400).json({ mensagem: "a mensagem é demasiado longa (máximo 2000 letras)" })
    try {
        res.status(201).json({ id: await chat.enviarMensagem(req.conversaId, req.usuario.id, escrito) })
    } catch (erro) {
        responderErro(res, erro, "erro ao enviar a mensagem")
    }
})

router.post("/:id/anexos", express.raw({ type: ["image/*", "application/pdf"], limit: "5mb" }), async (req, res) => {
    if (!Buffer.isBuffer(req.body) || !chat.tipoAnexo(req.body)) {
        return res.status(400).json({ mensagem: "só dá para enviar imagens (JPG, PNG ou WEBP) e PDF" })
    }
    let nome = texto(req.query.nome).replace(/[\x00-\x1f\\/]/g, "").slice(-150) || "ficheiro"
    try {
        res.status(201).json({ id: await chat.enviarAnexo(req.conversaId, req.usuario.id, req.body, nome) })
    } catch (erro) {
        responderErro(res, erro, "erro ao enviar o ficheiro")
    }
})

router.put("/:id/lidas", async (req, res) => {
    let ate = req.body?.ate
    if (!inteiro(ate)) return res.status(400).json({ mensagem: "dados inválidos" })
    try {
        await chat.marcarChatLido(req.conversaId, req.usuario.id, ate)
        res.status(200).json({ mensagem: "mensagens lidas" })
    } catch (erro) {
        responderErro(res, erro, "erro ao marcar as mensagens")
    }
})

router.delete("/:id/mensagens", async (req, res) => {
    try {
        await chat.limparConversa(req.conversaId, req.usuario.id)
        res.status(200).json({ mensagem: "conversa limpa" })
    } catch (erro) {
        responderErro(res, erro, "erro ao limpar a conversa")
    }
})

module.exports = router
