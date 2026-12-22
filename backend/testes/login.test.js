const conexao = require("../database/conexao")
const { request, app, com, entrar, SENHA } = require("./ajuda")

afterAll(() => conexao.end())

describe("login", () => {
    test("sem email ou senha da 400", async () => {
        let res = await request(app).post("/login").send({ email: "admin@teste.ao" })
        expect(res.status).toBe(400)
    })

    test("senha errada da 401", async () => {
        let res = await request(app).post("/login").send({ email: "admin@teste.ao", senha: "errada" })
        expect(res.status).toBe(401)
        expect(res.body.token).toBeUndefined()
    })

    test("conta que nao existe da 401", async () => {
        let res = await request(app).post("/login").send({ email: "ninguem@teste.ao", senha: SENHA })
        expect(res.status).toBe(401)
    })

    test("dados certos dao token e nao devolvem a senha", async () => {
        let res = await request(app).post("/login").send({ email: "admin@teste.ao", senha: SENHA })
        expect(res.status).toBe(200)
        expect(typeof res.body.token).toBe("string")
        expect(res.body.usuario.email).toBe("admin@teste.ao")
        expect(res.body.usuario.senha).toBeUndefined()
    })

    test("depois de 5 tentativas a conta fica travada um tempo", async () => {
        for (let i = 0; i < 5; i++) {
            await request(app).post("/login").send({ email: "tentativas@teste.ao", senha: "errada" })
        }
        let res = await request(app).post("/login").send({ email: "tentativas@teste.ao", senha: SENHA })
        expect(res.status).toBe(429)
    })
})

describe("sessao", () => {
    test("sem token da 401", async () => {
        let res = await request(app).get("/vendas")
        expect(res.status).toBe(401)
    })

    test("token inventado da 401", async () => {
        let res = await com("isto.nao.serve").get("/vendas")
        expect(res.status).toBe(401)
    })

    test("depois de sair o token deixa de servir", async () => {
        let token = await entrar("admin@teste.ao")
        expect((await com(token).get("/vendas")).status).toBe(200)
        expect((await com(token).post("/logout")).status).toBe(200)
        expect((await com(token).get("/vendas")).status).toBe(401)
    })
})
