// limite geral de pedidos por ip, para um script nao conseguir encher o servidor
const { rateLimit } = require("express-rate-limit")

function limitarPedidos(maximo = Number(process.env.LIMITE_PEDIDOS) || 600) {
    return rateLimit({
        windowMs: 60 * 1000,
        limit: maximo,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { mensagem: "demasiados pedidos, espera um minuto" }
    })
}

module.exports = limitarPedidos
