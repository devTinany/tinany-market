const crypto = require("crypto")
const conexao = require("../database/conexao")
const { com, entrar } = require("./ajuda")

let caixa, admin, produto
const nova = (extra = {}) => ({
    chave: crypto.randomUUID(), feita_em: new Date(Date.now() - 3600000).toISOString(),
    itens: [{ produto_id: produto, quantidade: 2, preco_unitario: 700 }], pagamentos: [{ metodo: "dinheiro", valor_pago: 2000 }], ...extra
})
const enviar = (venda) => com(caixa).post("/vendas/sem-rede").send(venda)
const stock = async () => (await conexao.query("select estoque from produtos where id = ?", [produto]))[0][0].estoque

beforeAll(async () => {
    caixa = await entrar("caixa@teste.ao")
    admin = await entrar("admin@teste.ao")
    produto = (await conexao.query("insert into produtos set ?", [{ nome: "Bolacha sem rede", preco: 700, preco_custo: 400, estoque: 10 }]))[0].insertId
    // outro ficheiro de testes pode ter deixado o caixa aberto
    await conexao.query("update caixas set status = 'fechado', data_fechamento = now() where status = 'aberto'")
})

afterAll(() => conexao.end())

describe("vendas sem internet", () => {
    test("sem caixa aberto nao entra e pode tentar-se outra vez", async () => {
        let venda = nova()
        expect((await enviar(venda)).status).toBe(400)
        await com(caixa).post("/caixa/abrir").send({ valor_inicial: 5000 })
        expect((await enviar(venda)).status).toBe(201)
        expect(await stock()).toBe(8)
    })

    test("fica paga, com o troco e com a hora em que foi feita", async () => {
        let venda = nova()
        let res = await enviar(venda)
        let [[v]] = await conexao.query("select * from vendas where id = ?", [res.body.venda.venda_id])
        expect([v.status, Number(v.total)]).toEqual(["paga", 1400])
        expect(Math.abs(new Date(v.data_venda) - new Date(venda.feita_em))).toBeLessThan(2000)
        let [[p]] = await conexao.query("select troco from pagamentos where venda_id = ?", [v.id])
        expect(Number(p.troco)).toBe(600)
    })

    test("a mesma venda nunca entra duas vezes", async () => {
        let venda = nova()
        let respostas = await Promise.all([enviar(venda), enviar(venda), enviar(venda)])
        expect(new Set(respostas.map(r => r.body.venda.venda_id)).size).toBe(1)
        expect(respostas.filter(r => r.status === 201)).toHaveLength(1)
        expect((await enviar(venda)).status).toBe(200)
        expect(await stock()).toBe(4)
    })

    test("sem stock suficiente a venda entra e o stock fica a zero", async () => {
        let res = await enviar(nova({ itens: [{ produto_id: produto, quantidade: 6, preco_unitario: 700 }], pagamentos: [{ metodo: "dinheiro", valor_pago: 4200 }] }))
        expect(res.status).toBe(201)
        expect(res.body.venda.faltas).toEqual([{ nome: "Bolacha sem rede", faltaram: 2 }])
        expect(await stock()).toBe(0)
        await conexao.query("update produtos set estoque = 50 where id = ?", [produto])
    })

    test("aceita o preco antigo mas nao um preco inventado", async () => {
        await com(admin).put(`/produtos/${produto}`).send({ nome: "Bolacha sem rede", preco: 900, preco_custo: 400, estoque: 50 }).expect(200)
        expect((await enviar(nova())).status).toBe(201)
        let res = await enviar(nova({ itens: [{ produto_id: produto, quantidade: 1, preco_unitario: 1 }] }))
        expect(res.status).toBe(409)
        let [[{ n }]] = await conexao.query("select count(*) as n from vendas_sem_rede where venda_id is null")
        expect(n).toBe(0)
    })

    test("se a venda tinha ficado por pagar no servidor, essa e cancelada", async () => {
        let chave = crypto.randomUUID()
        await com(caixa).post("/carrinho/adicionar").send({ produto_id: produto, quantidade: 2 }).expect(200)
        let antes = await stock()
        let feita = await com(caixa).post("/vendas/finalizar").set("Idempotency-Key", chave).send({}).expect(201)
        let res = await enviar(nova({ chave_finalizar: chave, itens: [{ produto_id: produto, quantidade: 2, preco_unitario: 900 }] }))
        expect(res.status).toBe(201)
        let [[velha]] = await conexao.query("select status from vendas where id = ?", [feita.body.venda.venda_id])
        expect(velha.status).toBe("cancelada")
        expect(await stock()).toBe(antes - 2)
    })

    test("dados errados nao passam", async () => {
        for (let mau of [{ chave: "curta" }, { feita_em: "ontem" }, { itens: [] }, { pagamentos: [] }, { itens: [{ produto_id: produto, quantidade: -1, preco_unitario: 700 }] },
            { feita_em: "2020-01-01T10:00:00Z" }, { pagamentos: [{ metodo: "dinheiro", valor_pago: 10 }] }]) {
            expect((await enviar(nova(mau))).status).toBe(400)
        }
    })
})
