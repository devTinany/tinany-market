const express = require("express")
const verificarToken = require("../middleware/auth")
const { responderErro } = require("../servicos/erros")
const { loginUsuario } = require("../servicos/usuarioService")
const { criarSessao, terminarSessao } = require("../servicos/sessaoService")
const { emailLigado, pedirRecuperacao, confirmarCodigo, usarRecuperacao } = require("../servicos/recuperacaoService")
const { contar, descontar, esquecer } = require("../servicos/tentativas")
const { texto, emailValido, senhaValida } = require("../servicos/validar")

const router = express.Router()

router.post("/login", async (req, res) => {
    let { email, senha } = req.body || {}
    if (typeof email !== "string" || typeof senha !== "string" || !email || !senha) {
        return res.status(400).json({ mensagem: "email e senha são obrigatórios" })
    }
    let daConta = `login|${req.ip}|${email.trim().toLowerCase()}`
    let doIp = `login|${req.ip}`
    try {
        // conta antes de verificar, para nao passarem varias ao mesmo tempo
        contar(daConta, 5)
        contar(doIp, 50)
        let usuario = await loginUsuario(email.trim(), senha)
        if (!usuario) return res.status(401).json({ mensagem: "email ou senha incorretos" })
        esquecer(daConta)
        descontar(doIp)
        res.json({ usuario, token: await criarSessao(usuario.id, req.get("user-agent")) })
    } catch (erro) {
        responderErro(res, erro, "erro ao fazer login")
    }
})

router.post("/logout", verificarToken, async (req, res) => {
    try {
        await terminarSessao(req.usuario.id, req.usuario.sessao)
        res.status(200).json({ mensagem: "sessão terminada" })
    } catch (erro) {
        responderErro(res, erro, "erro ao terminar a sessão")
    }
})

// a resposta e igual exista ou nao a conta
router.post("/recuperar-senha", (req, res) => {
    let email = texto(req.body?.email)
    if (!emailValido(email)) return res.status(400).json({ mensagem: "email inválido" })
    if (!emailLigado()) {
        return res.status(503).json({ mensagem: "O envio de emails ainda não está ligado. Pede ao administrador uma senha nova." })
    }
    try {
        contar(`recuperar|${req.ip}`, 10)
    } catch (erro) {
        return responderErro(res, erro, "erro ao recuperar a senha")
    }
    pedirRecuperacao(email).catch(erro => console.error("erro ao enviar o email de recuperação:", erro.message))
    res.status(200).json({ mensagem: "Se houver uma conta com esse email, vais receber um código dentro de minutos." })
})

// devolve a chave que serve para mudar a senha
router.post("/confirmar-codigo", async (req, res) => {
    let email = texto(req.body?.email)
    let codigo = texto(req.body?.codigo)
    if (!emailValido(email) || !/^\d{6}$/.test(codigo)) return res.status(400).json({ mensagem: "o código tem 6 números" })
    let daConta = `codigo|${email.toLowerCase()}`
    try {
        // o limite por email conta mesmo que se peca outro codigo
        contar(daConta, 15)
        contar(`codigo|${req.ip}`, 30)
        let chave = await confirmarCodigo(email, codigo)
        esquecer(daConta)
        res.status(200).json({ chave })
    } catch (erro) {
        responderErro(res, erro, "erro ao confirmar o código")
    }
})

router.post("/nova-senha", async (req, res) => {
    let { codigo, senha } = req.body || {}
    if (typeof codigo !== "string" || !/^[0-9a-f]{64}$/.test(codigo)) return res.status(400).json({ mensagem: "o pedido já não é válido, pede outro código" })
    if (!senhaValida(senha)) return res.status(400).json({ mensagem: "a senha deve ter entre 8 e 72 caracteres" })
    try {
        await usarRecuperacao(codigo, senha)
        res.status(200).json({ mensagem: "senha alterada" })
    } catch (erro) {
        responderErro(res, erro, "erro ao mudar a senha")
    }
})

module.exports = router
