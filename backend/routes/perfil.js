const express = require("express")
const verificarToken = require("../middleware/auth")
const { responderErro } = require("../servicos/erros")
const { verPerfil, guardarPerfil, mudarSenha } = require("../servicos/usuarioService")
const { preferenciasValidas, guardarPreferencias } = require("../servicos/preferenciaService")
const { listarSessoes, terminarSessao, terminarSessoes } = require("../servicos/sessaoService")
const { extensao, guardarImagem, removerImagem } = require("../servicos/imagemService")
const { texto, emailValido, senhaValida, dataValida } = require("../servicos/validar")

const router = express.Router()

// cada pessoa so mexe na sua propria conta
router.use(verificarToken)

router.get("/", async (req, res) => {
    try {
        res.status(200).json(await verPerfil(req.usuario.id))
    } catch (erro) {
        responderErro(res, erro, "erro ao carregar o perfil")
    }
})

router.put("/", async (req, res) => {
    let c = req.body || {}
    let erro = (mensagem) => res.status(400).json({ mensagem })
    let dados = {
        nome: texto(c.nome), email: texto(c.email), telefone: texto(c.telefone) || null,
        data_nascimento: texto(c.data_nascimento) || null, genero: c.genero || null,
        localizacao: texto(c.localizacao) || null, codigo_postal: texto(c.codigo_postal) || null
    }
    if (!dados.nome || dados.nome.length > 100) return erro("escreve um nome até 100 caracteres")
    if (!emailValido(dados.email)) return erro("email inválido")
    if (dados.telefone && !/^\+?[\d ]{6,20}$/.test(dados.telefone)) return erro("telefone inválido")
    if (dados.genero && !["masculino", "feminino"].includes(dados.genero)) return erro("género inválido")
    if (dados.localizacao?.length > 150) return erro("a localização é demasiado longa")
    if (dados.codigo_postal?.length > 20) return erro("o código postal é demasiado longo")
    if (dados.data_nascimento) {
        let nascimento = dados.data_nascimento
        if (!dataValida(nascimento) || nascimento < "1900-01-01" || new Date(nascimento) > new Date()) return erro("data de nascimento inválida")
    }
    try {
        res.status(200).json({ mensagem: "perfil guardado", usuario: await guardarPerfil(req.usuario.id, dados, c.senha_atual) })
    } catch (erro) {
        responderErro(res, erro, "erro ao guardar o perfil")
    }
})

router.put("/imagem", express.raw({ type: "image/*", limit: "2mb" }), async (req, res) => {
    if (!Buffer.isBuffer(req.body) || !extensao(req.body)) {
        return res.status(400).json({ mensagem: "a imagem tem de ser JPG, PNG ou WEBP" })
    }
    try {
        res.status(200).json({ imagem: await guardarImagem("usuarios", req.usuario.id, req.body) })
    } catch (erro) {
        responderErro(res, erro, "erro ao guardar a imagem")
    }
})

router.delete("/imagem", async (req, res) => {
    try {
        await removerImagem("usuarios", req.usuario.id)
        res.status(200).json({ mensagem: "imagem removida" })
    } catch (erro) {
        responderErro(res, erro, "erro ao remover a imagem")
    }
})

router.put("/preferencias", async (req, res) => {
    if (!preferenciasValidas(req.body)) return res.status(400).json({ mensagem: "preferências inválidas" })
    try {
        res.status(200).json(await guardarPreferencias(req.usuario.id, req.body))
    } catch (erro) {
        responderErro(res, erro, "erro ao guardar as preferências")
    }
})

router.put("/senha", async (req, res) => {
    let { atual, nova } = req.body || {}
    if (!senhaValida(nova)) return res.status(400).json({ mensagem: "a senha deve ter entre 6 e 72 caracteres" })
    try {
        await mudarSenha(req.usuario.id, atual, nova, req.usuario.sessao)
        res.status(200).json({ mensagem: "senha alterada" })
    } catch (erro) {
        responderErro(res, erro, "erro ao mudar a senha")
    }
})

router.get("/sessoes", async (req, res) => {
    try {
        let sessoes = await listarSessoes(req.usuario.id)
        res.status(200).json(sessoes.map(s => ({ ...s, atual: s.id === req.usuario.sessao })))
    } catch (erro) {
        responderErro(res, erro, "erro ao listar as sessões")
    }
})

// termina as outras, fica so esta
router.delete("/sessoes", async (req, res) => {
    try {
        await terminarSessoes(req.usuario.id, req.usuario.sessao)
        res.status(200).json({ mensagem: "sessões terminadas" })
    } catch (erro) {
        responderErro(res, erro, "erro ao terminar as sessões")
    }
})

module.exports = router
