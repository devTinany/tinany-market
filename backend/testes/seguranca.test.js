const express = require("express")
const jwt = require("jsonwebtoken")
const conexao = require("../database/conexao")
const { app, request, com, entrar } = require("./ajuda")
const limitarPedidos = require("../middleware/limite")
const documentacao = require("../docs/openapi")

let admin, caixa

beforeAll(async () => {
    admin = await entrar("admin@teste.ao")
    caixa = await entrar("caixa@teste.ao")
})

afterAll(() => conexao.end())

// muda o token por dentro, mantendo a sessao verdadeira
const dados = (token) => {
    let { id, sessao } = jwt.decode(token)
    return { id, sessao }
}
const base64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url")

describe("cabeçalhos", () => {
    test("todas as respostas levam as regras de segurança", async () => {
        let res = await request(app).get("/produtos")
        expect(res.headers["content-security-policy"]).toContain("default-src 'none'")
        expect(res.headers["strict-transport-security"]).toContain("max-age=")
        expect(res.headers["x-content-type-options"]).toBe("nosniff")
        expect(res.headers["x-frame-options"]).toBe("DENY")
        expect(res.headers["x-powered-by"]).toBeUndefined()
    })

    test("a página /docs tem regras próprias para poder abrir", async () => {
        let res = await request(app).get("/docs/")
        expect(res.status).toBe(200)
        expect(res.headers["content-security-policy"]).toContain("default-src 'self'")
        expect(res.headers["content-security-policy"]).toContain("frame-ancestors 'none'")
    })

    test("outro site não recebe autorização de cors", async () => {
        let res = await request(app).get("/produtos").set("Origin", "https://site-mau.example")
        expect(res.headers["access-control-allow-origin"]).toBeUndefined()
    })
})

describe("tokens", () => {
    test("um token sem assinatura (alg none) é recusado", async () => {
        let falso = `${base64({ alg: "none", typ: "JWT" })}.${base64(dados(admin))}.`
        let res = await com(falso).get("/usuarios")
        expect(res.status).toBe(401)
    })

    test("um token assinado com outra chave é recusado", async () => {
        let falso = jwt.sign(dados(admin), "chave-adivinhada")
        expect((await com(falso).get("/usuarios")).status).toBe(401)
    })

    test("só se aceita o algoritmo HS256, mesmo com a chave certa", async () => {
        let outro = jwt.sign(dados(admin), process.env.JWT_SECRET, { algorithm: "HS512" })
        expect((await com(outro).get("/usuarios")).status).toBe(401)
    })

    test("um token fora de prazo é recusado", async () => {
        let velho = jwt.sign({ ...dados(admin), exp: Math.floor(Date.now() / 1000) - 60 }, process.env.JWT_SECRET)
        expect((await com(velho).get("/usuarios")).status).toBe(401)
    })

    test("mudar o id dentro do token não dá a conta de outra pessoa", async () => {
        let { sessao } = dados(caixa)
        let { id } = dados(admin)
        let trocado = jwt.sign({ id, sessao }, process.env.JWT_SECRET)
        expect((await com(trocado).get("/usuarios")).status).toBe(401)
    })
})

// todas as rotas da documentacao que nao sao publicas, com 1 no lugar dos ids
const privadas = Object.entries(documentacao.paths).flatMap(([caminho, metodos]) =>
    Object.entries(metodos).filter(([, rota]) => !rota.security).map(([metodo]) => [metodo.toUpperCase(), caminho.replace(/\{[^}]+\}/g, "1")]))

describe("permissões", () => {
    test("há muitas rotas privadas para testar", () => {
        expect(privadas.length).toBeGreaterThan(100)
    })

    test.each(privadas)("%s %s sem sessão dá 401", async (metodo, caminho) => {
        let res = await request(app)[metodo.toLowerCase()](caminho)
        expect(res.status).toBe(401)
    })

    test.each(["/usuarios", "/auditoria", "/copias"])("o caixa não abre %s", async (rota) => {
        expect((await com(caixa).get(rota)).status).toBe(403)
    })

    test("o caixa não se faz admin pelo perfil", async () => {
        let perfil = (await com(caixa).get("/perfil")).body
        let res = await com(caixa).put("/perfil").send({ nome: perfil.nome, email: perfil.email, tipo: "admin", nivel_acesso_id: 1 })
        expect(res.status).toBe(200)
        expect((await com(caixa).get("/usuarios")).status).toBe(403)
    })

    test("a lista de contas nunca devolve senhas", async () => {
        let res = await com(admin).get("/usuarios")
        expect(res.status).toBe(200)
        expect(JSON.stringify(res.body)).not.toMatch(/"senha"|\$2[aby]\$/)
    })
})

describe("dados maus", () => {
    test("sql na pesquisa não devolve todos os produtos", async () => {
        let res = await com(admin).get("/produtos/pesquisar").query({ nome: "' or 1=1 -- " })
        expect(res.status).toBe(200)
        expect(res.body.produtos).toHaveLength(0)
    })

    test("sql na ordem é ignorado", async () => {
        let res = await com(admin).get("/produtos/pesquisar").query({ ordenar: "nome; drop table produtos" })
        expect(res.status).toBe(200)
        let [[{ total }]] = await conexao.query("select count(*) as total from produtos")
        expect(total).toBeGreaterThan(0)
    })

    test("sql no id dá 400", async () => {
        expect((await com(admin).get("/vendas/1 or 1=1")).status).toBe(400)
    })

    test("um texto com nome de imagem é recusado", async () => {
        let res = await com(admin).put("/produtos/1/imagem").set("Content-Type", "image/png").send(Buffer.from("<script>alert(1)</script>"))
        expect(res.status).toBe(400)
    })

    test("não dá para sair da pasta das imagens", async () => {
        let res = await request(app).get("/uploads/..%2f.env")
        expect(res.status).toBe(404)
        expect(res.text).not.toMatch(/JWT_SECRET|DB_PASSWORD/)
    })

    test("json partido dá 400 sem mostrar detalhes do servidor", async () => {
        let res = await request(app).post("/login").set("Content-Type", "application/json").send("{ email: ")
        expect(res.status).toBe(400)
        expect(res.body).toEqual({ mensagem: "pedido inválido" })
    })

    test("um pedido enorme é cortado", async () => {
        let res = await request(app).post("/login").send({ email: "a@b.ao", senha: "x".repeat(200 * 1024) })
        expect(res.status).toBe(413)
    })

    test("uma senha com menos de 8 caracteres é recusada", async () => {
        let res = await com(caixa).put("/perfil/senha").send({ atual: "Senha123!", nova: "curta12" })
        expect(res.status).toBe(400)
    })
    test("o email do cliente tem de ter forma de email", async () => {
        for (let email of ["joao@mail", "joao@mail..ao", "jo ao@mail.ao", "@mail.ao"]) {
            let res = await com(admin).post("/clientes").send({ nome: "Teste Email", email })
            expect(res.status).toBe(400)
        }
        let res = await com(admin).post("/clientes").send({ nome: "Teste Email", email: "joao@mail.co.ao" })
        expect(res.status).toBe(201)
    })

    test("o webhook so devolve um desafio que seja numero", async () => {
        let antes = { ...process.env }
        process.env.WHATSAPP_VERIFY_TOKEN = "chave-de-teste"
        process.env.WHATSAPP_APP_SECRET = "segredo-de-teste"
        try {
            let base = "/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=chave-de-teste&hub.challenge="
            let mau = await request(app).get(base + encodeURIComponent("<script>alert(1)</script>"))
            expect(mau.status).toBe(403)
            let bom = await request(app).get(base + "1158201444")
            expect(bom.status).toBe(200)
            expect(bom.text).toBe("1158201444")
        } finally {
            process.env.WHATSAPP_VERIFY_TOKEN = antes.WHATSAPP_VERIFY_TOKEN ?? ""
            process.env.WHATSAPP_APP_SECRET = antes.WHATSAPP_APP_SECRET ?? ""
            if (!antes.WHATSAPP_VERIFY_TOKEN) delete process.env.WHATSAPP_VERIFY_TOKEN
            if (!antes.WHATSAPP_APP_SECRET) delete process.env.WHATSAPP_APP_SECRET
        }
    })
})

describe("limite de pedidos", () => {
    test("passado o limite responde 429 e diz quando voltar", async () => {
        let mini = express()
        mini.use(limitarPedidos(3))
        mini.get("/", (req, res) => res.json({ ok: true }))
        for (let i = 0; i < 3; i++) expect((await request(mini).get("/")).status).toBe(200)
        let res = await request(mini).get("/")
        expect(res.status).toBe(429)
        expect(Number(res.headers["retry-after"])).toBeGreaterThan(0)
        expect(res.body.mensagem).toBe("demasiados pedidos, espera um minuto")
    })
})
