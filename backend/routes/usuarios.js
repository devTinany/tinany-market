const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const auditoria = require("../middleware/auditoria")
const { responderErro } = require("../servicos/erros")
const { registarLog } = require("../servicos/permissaoService")
const { texto, emailValido, senhaValida } = require("../servicos/validar")
const { criarConta, listarUsuarios, alterarConta, eliminarUsuario } = require("../servicos/usuarioService")

const router = express.Router()

router.use(verificarToken, verificarAdmin)

router.param("id", (req, res, next, id) => {
    req.contaId = Number(id)
    if (!Number.isInteger(req.contaId) || req.contaId <= 0) return res.status(400).json({ mensagem: "id inválido" })
    next()
})

// na edicao a senha e opcional
const validar = (nova) => (req, res, next) => {
    let c = req.body || {}
    let erro = (mensagem) => res.status(400).json({ mensagem })
    let nome = texto(c.nome)
    let email = texto(c.email)
    if (!nome || nome.length > 100) return erro("escreve um nome até 100 caracteres")
    if (!emailValido(email)) return erro("email inválido")
    if ((nova || c.senha) && !senhaValida(c.senha)) return erro("a senha deve ter entre 8 e 72 caracteres")
    if (!Number.isInteger(c.nivel_acesso_id)) return erro("escolhe o nível")
    if (!nova && typeof c.bloqueado !== "boolean") return erro("dados inválidos")
    req.dados = { nome, email, senha: c.senha || null, nivelId: c.nivel_acesso_id, bloqueado: c.bloqueado }
    next()
}

const anotar = (req, acao, detalhes) =>
    registarLog(req.usuario.id, acao, "usuarios", detalhes, req.ip, req.get("user-agent"))

router.get("/", async (req, res) => {
    try {
        res.status(200).json(await listarUsuarios())
    } catch (erro) {
        responderErro(res, erro, "erro ao listar utilizadores")
    }
})

router.post("/", validar(true), auditoria("usuarios", "criar"), async (req, res) => {
    try {
        let conta = await criarConta(req.dados)
        await anotar(req, "criou utilizador", `utilizador ${conta.id}, nível ${req.dados.nivelId}`)
        res.status(201).json(conta)
    } catch (erro) {
        responderErro(res, erro, "erro ao criar utilizador")
    }
})

router.put("/:id", validar(false), auditoria("usuarios", "editar"), async (req, res) => {
    try {
        await alterarConta(req.contaId, req.dados, req.usuario.id)
        let { nivelId, bloqueado, senha } = req.dados
        await anotar(req, "alterou utilizador", `utilizador ${req.contaId}, nível ${nivelId}${bloqueado ? ", bloqueado" : ""}${senha ? ", senha nova" : ""}`)
        res.status(200).json({ mensagem: "utilizador alterado" })
    } catch (erro) {
        responderErro(res, erro, "erro ao alterar utilizador")
    }
})

router.delete("/:id", auditoria("usuarios", "apagar"), async (req, res) => {
    if (req.contaId === req.usuario.id) return res.status(400).json({ mensagem: "não podes eliminar a tua conta" })
    try {
        let eliminado = await eliminarUsuario(req.contaId)
        if (!eliminado) return res.status(404).json({ mensagem: "utilizador não encontrado" })
        await anotar(req, "eliminou utilizador", `utilizador ${req.contaId}`)
        res.status(200).json({ mensagem: "utilizador eliminado" })
    } catch (erro) {
        responderErro(res, erro, "erro ao eliminar utilizador")
    }
})

module.exports = router
