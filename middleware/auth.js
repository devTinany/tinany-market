const jwt = require("jsonwebtoken")
function verificarToken(req, res, next) {
    let cabecalho = req.headers.authorization
      if (!cabecalho) {
        return res.status(401).json({
            mensagem: "Token não fornecido"
        })
    }

    let token= cabecalho.split(" ")[1]
    
    try {
        let dados = jwt.verify(token, process.env.JWT_SECRET)

        req.usuario = dados

        next()
    } catch (erro) {
        return res.status(401).json({
            mensagem: "Token inválido ou expirado"
        })
    }
}

module.exports= verificarToken                      