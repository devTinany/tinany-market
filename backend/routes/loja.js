const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const auditoria = require("../middleware/auditoria")
const { responderErro } = require("../servicos/erros")
const { lerLoja, guardarLoja } = require("../servicos/lojaService")
const { taxas } = require("../servicos/ivaService")
const { metodos } = require("../servicos/pagamentoService")
const { texto } = require("../servicos/validar")

const router = express.Router()

router.use(verificarToken)

router.get("/", async (req, res) => {
    try {
        res.status(200).json(await lerLoja())
    } catch (erro) {
        responderErro(res, erro, "erro ao carregar os dados da loja")
    }
})

const maximos = { nome: 100, endereco: 150, telefone: 30, nif: 20, slogan: 100, suporte: 30 }
const ligadoOuNao = (v) => typeof v === "boolean"
const outros = {
    iva_ligado: ligadoOuNao,
    iva: (v) => taxas.includes(v),
    papel: (v) => v === 80 || v === 58,
    imprimir_sozinho: ligadoOuNao
}

router.put("/", verificarAdmin, auditoria("configuracoes_loja", "editar", { onde: () => 1 }), async (req, res) => {
    let c = req.body || {}
    let dados = Object.fromEntries(Object.keys(maximos).map(campo => [campo, texto(c[campo])]))
    if (!dados.nome) return res.status(400).json({ mensagem: "escreve o nome da loja" })
    let longo = Object.keys(maximos).find(campo => dados[campo].length > maximos[campo])
    if (longo) return res.status(400).json({ mensagem: `o campo ${longo} é demasiado longo` })
    if (!Array.isArray(c.metodos) || c.metodos.length === 0 || !c.metodos.every(m => metodos.includes(m))) {
        return res.status(400).json({ mensagem: "deixa pelo menos um método de pagamento ligado" })
    }
    // o que nao vier fica como estava
    for (let [campo, serve] of Object.entries(outros)) {
        if (c[campo] === undefined) continue
        if (!serve(c[campo])) return res.status(400).json({ mensagem: "dados inválidos" })
        dados[campo] = c[campo]
    }
    try {
        res.status(200).json(await guardarLoja({ ...dados, metodos: c.metodos }))
    } catch (erro) {
        responderErro(res, erro, "erro ao guardar os dados da loja")
    }
})

module.exports = router
