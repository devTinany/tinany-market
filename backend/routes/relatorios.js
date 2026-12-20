const express = require("express")
const verificarToken = require("../middleware/auth")
const permissao = require("../middleware/permissao")
const { responderErro } = require("../servicos/erros")
const { relatorioVendas, relatorioStock } = require("../servicos/relatorioService")

const router = express.Router()

router.use(verificarToken, permissao("relatorios", "ver"))

// aceita so datas reais no formato 2026-12-31
function lerData(texto) {
    let partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto)
    if (!partes) return null
    let [ano, mes, dia] = partes.slice(1).map(Number)
    let data = new Date(ano, mes - 1, dia)
    return ano >= 2000 && data.getMonth() === mes - 1 && data.getDate() === dia ? data : null
}

router.get("/vendas", async (req, res) => {
    let inicio = lerData(req.query.inicio)
    let fim = lerData(req.query.fim)
    if (!inicio || !fim) return res.status(400).json({ mensagem: "datas inválidas" })
    if (inicio > fim) return res.status(400).json({ mensagem: "a data inicial é depois da final" })
    if (fim.getFullYear() - inicio.getFullYear() > 5) return res.status(400).json({ mensagem: "escolhe no máximo 5 anos" })

    try {
        res.status(200).json(await relatorioVendas(inicio, fim, req.usuario.tipo === "admin"))
    } catch (erro) {
        responderErro(res, erro, "erro ao gerar o relatório")
    }
})

router.get("/stock", async (req, res) => {
    try {
        res.status(200).json(await relatorioStock(req.usuario.tipo === "admin"))
    } catch (erro) {
        responderErro(res, erro, "erro ao gerar o relatório")
    }
})

module.exports = router
