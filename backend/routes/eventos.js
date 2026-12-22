const express = require("express")
const verificarToken = require("../middleware/auth")
const { lerSessao } = require("../servicos/sessaoService")
const { ouvir } = require("../servicos/eventosService")

const router = express.Router()

// ligacoes abertas por conta, para ninguem gastar o servidor com centenas delas
const abertas = new Map()
const maximo = 5

// fica aberto e manda um aviso sempre que algo muda (server-sent events)
router.get("/", verificarToken, (req, res) => {
    let conta = req.usuario.id
    if ((abertas.get(conta) || 0) >= maximo) return res.status(429).json({ mensagem: "demasiadas ligações abertas" })
    abertas.set(conta, (abertas.get(conta) || 0) + 1)

    res.set({
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        // para o nginx e outros proxies nao guardarem os avisos
        "X-Accel-Buffering": "no"
    })
    res.flushHeaders()
    // se cair, o navegador volta a ligar ao fim de 5 segundos
    res.write("retry: 5000\n\n")
    res.write("event: ligado\ndata: {}\n\n")

    let parar = ouvir(({ tipo, em }) => res.write(`event: mudanca\ndata: ${JSON.stringify({ tipo, em })}\n\n`))

    // de vez em quando: mantem a ligacao viva e fecha se a sessao terminou
    let token = req.get("authorization").split(" ")[1]
    let batida = setInterval(async () => {
        let sessao = await lerSessao(token).catch(() => undefined)
        if (!sessao) return res.end()
        res.write(": ainda aqui\n\n")
    }, Number(process.env.EVENTOS_BATIDA) || 25 * 1000)

    res.on("close", () => {
        clearInterval(batida)
        parar()
        let n = (abertas.get(conta) || 1) - 1
        if (n > 0) abertas.set(conta, n)
        else abertas.delete(conta)
    })
})

module.exports = router
