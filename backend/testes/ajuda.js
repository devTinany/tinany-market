const request = require("supertest")
const app = require("../app")

const SENHA = "Senha123!"

async function entrar(email) {
    let res = await request(app).post("/login").send({ email, senha: SENHA })
    if (res.status !== 200) throw new Error(`login de ${email} falhou: ${res.status}`)
    return res.body.token
}

// pedido ja com o token da conta
function com(token) {
    let auth = (r) => r.set("Authorization", `Bearer ${token}`)
    return {
        get: (url) => auth(request(app).get(url)),
        post: (url) => auth(request(app).post(url)),
        put: (url) => auth(request(app).put(url)),
        delete: (url) => auth(request(app).delete(url))
    }
}

module.exports = { app, request, entrar, com, SENHA }
