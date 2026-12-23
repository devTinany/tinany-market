// limite geral de pedidos por ip, para um script nao conseguir encher o servidor
const janela = 60 * 1000

function limitarPedidos(maximo = Number(process.env.LIMITE_PEDIDOS) || 600) {
    let contas = new Map()
    setInterval(() => {
        for (let [ip, c] of contas) if (c.ate <= Date.now()) contas.delete(ip)
    }, janela).unref()

    return (req, res, next) => {
        let agora = Date.now()
        let c = contas.get(req.ip)
        if (!c || c.ate <= agora) {
            c = { total: 0, ate: agora + janela }
            contas.set(req.ip, c)
        }
        c.total++
        if (c.total > maximo) {
            res.set("Retry-After", String(Math.ceil((c.ate - agora) / 1000)))
            return res.status(429).json({ mensagem: "demasiados pedidos, espera um minuto" })
        }
        next()
    }
}

module.exports = limitarPedidos
