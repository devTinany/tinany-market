const express = require("express")
const jwt = require("jsonwebtoken")
const { loginUsuario } = require("../servicos/usuarioService")

const router = express.Router()

router.post("/login", async (req, res) => {
    let { email, senha } = req.body || {}
    if (typeof email !== "string" || typeof senha !== "string" || !email || !senha) {
        return res.status(400).json({ mensagem: "email e senha sao obrigatorios" })
    }

    try {
        let usuario = await loginUsuario(email, senha)
        if (!usuario) return res.status(401).json({ mensagem: "email ou senha incorretos" })

        let token = jwt.sign(
            { id: usuario.id, email: usuario.email, tipo: usuario.tipo },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        )
        res.json({ usuario, token })
    } catch (erro) {
        console.error("erro no login:", erro.message)
        res.status(500).json({ mensagem: "erro ao fazer login" })
    }
})

module.exports = router
