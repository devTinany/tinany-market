const express = require("express")
const verificarToken = require("../middleware/auth")
const { responderErro } = require("../servicos/erros")
const { loginUsuario } = require("../servicos/usuarioService")
const { criarSessao, terminarSessao } = require("../servicos/sessaoService")
const { emailLigado, pedirRecuperacao, usarRecuperacao } = require("../servicos/recuperacaoService")
const { texto, emailValido, senhaValida } = require("../servicos/validar")

const router = express.Router()

router.post("/login", async (req, res) => {
    let { email, senha } = req.body || {}
    if (typeof email !== "string" || typeof senha !== "string" || !email || !senha) {
        return res.status(400).json({ mensagem: "email e senha são obrigatórios" })
    }
    try {
        let usuario = await loginUsuario(email.trim(), senha)
        if (!usuario) return res.status(401).json({ mensagem: "email ou senha incorretos" })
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
    pedirRecuperacao(email).catch(erro => console.error("erro ao enviar o email de recuperação:", erro.message))
    res.status(200).json({ mensagem: "Se houver uma conta com esse email, vais receber um link dentro de minutos." })
})

router.post("/nova-senha", async (req, res) => {
    let { codigo, senha } = req.body || {}
    if (typeof codigo !== "string" || !/^[0-9a-f]{64}$/.test(codigo)) return res.status(400).json({ mensagem: "este link já não é válido, pede outro" })
    if (!senhaValida(senha)) return res.status(400).json({ mensagem: "a senha deve ter entre 6 e 72 caracteres" })
    try {
        await usarRecuperacao(codigo, senha)
        res.status(200).json({ mensagem: "senha alterada" })
    } catch (erro) {
        responderErro(res, erro, "erro ao mudar a senha")
    }
})

module.exports = router
