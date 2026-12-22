const conexao = require("../database/conexao")
const { com, entrar } = require("./ajuda")

let caixa, operador, admin

beforeAll(async () => {
    caixa = await entrar("caixa@teste.ao")
    operador = await entrar("operador@teste.ao")
    admin = await entrar("admin@teste.ao")
})

afterAll(() => conexao.end())

describe("permissoes", () => {
    test("o caixa nao pode cancelar vendas", async () => {
        let res = await com(caixa).post("/vendas/1/cancelar").send({ motivo: "teste" })
        expect(res.status).toBe(403)
    })

    test("a tentativa negada fica registada", async () => {
        let [linhas] = await conexao.query("select * from logs_atividade where detalhes = 'acesso negado' and modulo = 'vendas'")
        expect(linhas.length).toBeGreaterThan(0)
    })

    test("o caixa nao pode criar produtos", async () => {
        let res = await com(caixa).post("/produtos").send({ nome: "Feijao", preco: 900, estoque: 5 })
        expect(res.status).toBe(403)
    })

    test("o operador nao pode fazer vendas", async () => {
        let res = await com(operador).post("/vendas/finalizar").send({})
        expect(res.status).toBe(403)
    })

    test("o caixa nao ve relatorios", async () => {
        let res = await com(caixa).get("/relatorios/vendas")
        expect(res.status).toBe(403)
    })

    test("o admin pode ver as vendas", async () => {
        let res = await com(admin).get("/vendas")
        expect(res.status).toBe(200)
    })
})
