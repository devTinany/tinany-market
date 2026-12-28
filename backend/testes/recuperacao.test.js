const mockEnviar = jest.fn(async () => {})
jest.mock("../servicos/emailService", () => ({ emailLigado: () => true, enviar: mockEnviar }))

const bcrypt = require("bcrypt")
const conexao = require("../database/conexao")
const { esquecer } = require("../servicos/tentativas")
const { request, app, SENHA } = require("./ajuda")

const EMAIL = "esquecida@teste.ao"
const NOVA = "OutraSenha1!"

const pedir = (email = EMAIL) => request(app).post("/recuperar-senha").send({ email })
const confirmar = (codigo, email = EMAIL) => request(app).post("/confirmar-codigo").send({ email, codigo })
const entrar = (senha) => request(app).post("/login").send({ email: EMAIL, senha })
const errado = (codigo) => String((Number(codigo) + 1) % 1000000).padStart(6, "0")

// o email sai depois da resposta, por isso espera-se por ele
async function receberCodigo() {
    await pedir().expect(200)
    for (let i = 0; i < 50 && mockEnviar.mock.calls.length === 0; i++) await new Promise(r => setTimeout(r, 20))
    return mockEnviar.mock.calls[0][2].match(/\d{6}/)[0]
}

beforeAll(async () => {
    // conta so deste ficheiro, porque a senha muda
    await conexao.query("insert into usuarios (nome, email, senha, tipo, nivel_acesso_id) values ('Esquecida', ?, ?, 'funcionario', 3)", [EMAIL, await bcrypt.hash(SENHA, 4)])
    // como numa base antiga: a tabela tem de aparecer sozinha
    await conexao.query("drop table if exists codigos_recuperacao")
    await request(app).post("/confirmar-codigo").send({ email: EMAIL, codigo: "000000" })
})

beforeEach(async () => {
    mockEnviar.mockClear()
    esquecer(`codigo|${EMAIL}`)
    await conexao.query("delete from codigos_recuperacao")
})

afterAll(async () => {
    await conexao.query("delete from usuarios where email = ?", [EMAIL])
    await conexao.end()
})

describe("recuperar a senha com codigo", () => {
    test("o codigo certo da uma chave que muda a senha uma so vez", async () => {
        let codigo = await receberCodigo()
        let res = await confirmar(codigo).expect(200)
        expect(res.body.chave).toMatch(/^[0-9a-f]{64}$/)

        await request(app).post("/nova-senha").send({ codigo: res.body.chave, senha: NOVA }).expect(200)
        expect((await entrar(SENHA)).status).toBe(401)
        expect((await entrar(NOVA)).status).toBe(200)

        await request(app).post("/nova-senha").send({ codigo: res.body.chave, senha: SENHA }).expect(400)
        await confirmar(codigo).expect(400)
    })

    test("na base fica so o resumo do codigo", async () => {
        let codigo = await receberCodigo()
        let [[linha]] = await conexao.query("select codigo from codigos_recuperacao")
        expect(linha.codigo).toHaveLength(64)
        expect(linha.codigo).not.toContain(codigo)
    })

    test("codigo errado nao serve, mas ainda se pode tentar o certo", async () => {
        let codigo = await receberCodigo()
        await confirmar(errado(codigo)).expect(400)
        await confirmar(codigo).expect(200)
    })

    test("depois de 5 tentativas erradas nem o codigo certo serve", async () => {
        let codigo = await receberCodigo()
        for (let i = 0; i < 5; i++) await confirmar(errado(codigo)).expect(400)
        await confirmar(codigo).expect(400)
    })

    test("depois de 10 minutos o codigo deixa de servir", async () => {
        let codigo = await receberCodigo()
        await conexao.query("update codigos_recuperacao set criado_em = now() - interval 11 minute")
        await confirmar(codigo).expect(400)
    })

    test("o codigo so serve para a conta que o pediu", async () => {
        let codigo = await receberCodigo()
        await confirmar(codigo, "caixa@teste.ao").expect(400)
    })

    test("uma conta que nao existe recebe a mesma resposta e nao sai email", async () => {
        let existe = await pedir()
        let nao = await pedir("ninguem@teste.ao")
        expect(nao.status).toBe(existe.status)
        expect(nao.body).toEqual(existe.body)
        await new Promise(r => setTimeout(r, 150))
        expect(mockEnviar.mock.calls.filter(c => c[0] === "ninguem@teste.ao")).toHaveLength(0)
    })

    test("pedir duas vezes seguidas manda so um email", async () => {
        await receberCodigo()
        await pedir().expect(200)
        await new Promise(r => setTimeout(r, 150))
        expect(mockEnviar).toHaveBeenCalledTimes(1)
    })

    test("codigo mal escrito da 400", async () => {
        await confirmar("12ab56").expect(400)
        await confirmar("123").expect(400)
    })

    test("muitas tentativas seguidas na mesma conta dao 429", async () => {
        for (let i = 0; i < 15; i++) await confirmar("000000", "travada@teste.ao")
        await confirmar("000000", "travada@teste.ao").expect(429)
    })
})
