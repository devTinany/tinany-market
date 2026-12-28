const conexao = require("../database/conexao")
const { com, entrar } = require("./ajuda")

let admin, caixa, n = 0
const daqui = async (dias) => (await conexao.query("select date_format(curdate() + interval ? day, '%Y-%m-%d') as d", [dias]))[0][0].d
const lotes = async (id) => (await com(admin).get(`/produtos/${id}/validades`).expect(200)).body.map(l => [l.dias, l.restam])
const criar = async (estoque) => (await conexao.query("insert into produtos set ?", [{ nome: `Iogurte ${++n}`, preco: 300, estoque }]))[0].insertId
const entrada = (id, quantidade, validade) => com(admin).post(`/produtos/${id}/entrada`).send({ quantidade, validade })

beforeAll(async () => {
    admin = await entrar("admin@teste.ao")
    caixa = await entrar("caixa@teste.ao")
})

afterAll(() => conexao.end())

describe("validades", () => {
    test("vende-se primeiro o que acaba mais cedo", async () => {
        let id = await criar(0)
        await entrada(id, 5, await daqui(3)).expect(200)
        await entrada(id, 5, await daqui(30)).expect(200)
        await com(admin).post(`/produtos/${id}/saida`).send({ quantidade: 2 }).expect(200)
        expect(await lotes(id)).toEqual([[3, 3], [30, 5]])
        await com(admin).post(`/produtos/${id}/saida`).send({ quantidade: 4 }).expect(200)
        expect(await lotes(id)).toEqual([[30, 4]])
    })

    test("um lote vendido nao volta quando chega mercadoria", async () => {
        let id = await criar(0)
        await entrada(id, 5, await daqui(2)).expect(200)
        await com(admin).post(`/produtos/${id}/saida`).send({ quantidade: 5 }).expect(200)
        await entrada(id, 8).expect(200)
        expect(await lotes(id)).toEqual([])
        await com(admin).post(`/produtos/${id}/ajuste`).send({ quantidadeFinal: 20 }).expect(200)
        expect(await lotes(id)).toEqual([])
    })

    test("por a data no stock que ja existe, sem passar do que ha", async () => {
        let id = await criar(10)
        let validade = await daqui(5)
        await com(admin).post(`/produtos/${id}/validades`).send({ quantidade: 6, validade }).expect(201)
        await com(admin).post(`/produtos/${id}/validades`).send({ quantidade: 5, validade }).expect(400)
        await com(admin).post(`/produtos/${id}/validades`).send({ quantidade: 4, validade }).expect(201)
        expect(await lotes(id)).toEqual([[5, 10]])
    })

    test("aparece na lista e no sino so o que esta perto", async () => {
        let id = await criar(0)
        let antes = (await com(admin).get("/notificacoes/resumo")).body.validades
        await entrada(id, 3, await daqui(-1)).expect(200)
        await entrada(id, 3, await daqui(60)).expect(200)
        let lista = (await com(caixa).get("/produtos/validades").expect(200)).body.filter(l => l.produto_id === id)
        expect(lista).toHaveLength(1)
        expect(lista[0]).toMatchObject({ dias: -1, restam: 3 })
        expect(typeof antes).toBe("number")
        expect((await com(caixa).get("/produtos/validades?dias=abc")).status).toBe(400)
    })

    test("retirar baixa o stock e o lote", async () => {
        let id = await criar(4)
        await entrada(id, 3, await daqui(-2)).expect(200)
        let [lote] = (await com(admin).get(`/produtos/${id}/validades`)).body
        await com(caixa).post(`/produtos/${id}/validades/${lote.id}/retirar`).expect(403)
        let res = await com(admin).post(`/produtos/${id}/validades/${lote.id}/retirar`).expect(200)
        expect(res.body).toEqual({ retiradas: 3, estoque: 4 })
        await com(admin).post(`/produtos/${id}/validades/${lote.id}/retirar`).expect(404)
    })

    test("apagar a data nao mexe no stock", async () => {
        let id = await criar(0)
        await entrada(id, 3, await daqui(1)).expect(200)
        let [lote] = (await com(admin).get(`/produtos/${id}/validades`)).body
        await com(admin).delete(`/produtos/${id}/validades/${lote.id}`).expect(200)
        let [[p]] = await conexao.query("select estoque from produtos where id = ?", [id])
        expect(p.estoque).toBe(3)
    })

    test("criar produto com validade e datas que nao existem", async () => {
        let dados = { nome: "Queijo", preco: 900, estoque: 7 }
        await com(admin).post("/produtos").send({ ...dados, validade: "2026-02-31" }).expect(400)
        await com(admin).post("/produtos").send({ ...dados, validade: await daqui(9) }).expect(201)
        let [[p]] = await conexao.query("select id from produtos where nome = 'Queijo'")
        expect(await lotes(p.id)).toEqual([[9, 7]])
    })
})
