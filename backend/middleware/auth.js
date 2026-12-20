const { lerSessao } = require("../servicos/sessaoService")

async function verificarToken(req, res, next) {
    let token = (req.headers.authorization || "").split(" ")[1]
    if (!token) return res.status(401).json({ mensagem: "Token não fornecido" })

    try {
        req.usuario = await lerSessao(token)
    } catch (erro) {
        console.error("erro ao ler a sessão:", erro)
        return res.status(500).json({ mensagem: "erro ao verificar a sessão" })
    }
    if (!req.usuario) return res.status(401).json({ mensagem: "sessão inválida ou terminada" })
    next()
}

module.exports = verificarToken
