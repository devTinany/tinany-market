const crypto = require("crypto")
const conexao = require("../database/conexao")
const { com, entrar } = require("./ajuda")

let caixa, admin, produto

const novaChave = () => crypto.randomUUID()
const contarVendas = async () => (await conexao.query("select count(*) as n from vendas"))[0][0].n
const stock = async () => (await conexao.query("select estoque from produtos where id = ?", [produto]))[0][0].estoque

// carrinho com 2 unidades do produto destes testes
async function encher(token) {
    await com(token).delete("/carrinho/limpar")
    await com(token).post("/carrinho/adicionar").send({ produto_id: produto, quantidade: 2 }).expect(200)
}

beforeAll(async () => {
    caixa = await entrar("caixa@teste.ao")
    admin = await entrar("admin@teste.ao")
    // um produto so destes testes, para nao mexer nos das outras
    let res = await com(admin).post("/produtos").send({ nome: "Acucar 1kg", preco: 700, estoque: 50 })
    produto = res.body.produto.id
})

afterAll(() => conexao.end())

describe("idempotencia", () => {
    test("o mesmo pedido duas vezes grava uma venda so e devolve a mesma resposta", async () => {
        await encher(caixa)
        let chave = novaChave()
        let vendas = await contarVendas()
        let antes = await stock()

        let primeira = await com(caixa).post("/vendas/finalizar").set("Idempotency-Key", chave).send({ total: 1400 })
        expect(primeira.status).toBe(201)

        // a internet falhou e o caixa carregou outra vez
        let segunda = await com(caixa).post("/vendas/finalizar").set("Idempotency-Key", chave).send({ total: 1400 })
        expect(segunda.status).toBe(201)
        expect(segunda.headers["idempotent-replayed"]).toBe("true")
        expect(segunda.body.venda.venda_id).toBe(primeira.body.venda.venda_id)

        expect(await contarVendas()).toBe(vendas + 1)
        expect(await stock()).toBe(antes - 2)
    })

    test("pagar duas vezes com a mesma chave so paga uma vez", async () => {
        await encher(caixa)
        await com(caixa).post("/caixa/abrir").send({ valor_inicial: 0 })
        let venda = (await com(caixa).post("/vendas/finalizar").send({ total: 1400 })).body.venda.venda_id
        let chave = novaChave()
        let corpo = { pagamentos: [{ metodo: "dinheiro", valor_pago: 2000 }] }

        let primeira = await com(caixa).post(`/vendas/${venda}/pagar`).set("Idempotency-Key", chave).send(corpo)
        expect(primeira.status).toBe(200)
        let segunda = await com(caixa).post(`/vendas/${venda}/pagar`).set("Idempotency-Key", chave).send(corpo)
        expect(segunda.status).toBe(200)
        expect(segunda.body).toEqual(primeira.body)

        let [[{ n }]] = await conexao.query("select count(*) as n from pagamentos where venda_id = ?", [venda])
        expect(n).toBe(1)
    })

    test("dois pedidos ao mesmo tempo com a mesma chave so gravam uma venda", async () => {
        await encher(caixa)
        let chave = novaChave()
        let vendas = await contarVendas()
        let pedido = () => com(caixa).post("/vendas/finalizar").set("Idempotency-Key", chave).send({ total: 1400 })
        let respostas = await Promise.all([pedido(), pedido()])

        expect(respostas.map(r => r.status)).toContain(201)
        expect(await contarVendas()).toBe(vendas + 1)
    })

    test("a mesma chave com outros dados e recusada", async () => {
        await encher(caixa)
        let chave = novaChave()
        await com(caixa).post("/vendas/finalizar").set("Idempotency-Key", chave).send({ total: 1400 }).expect(201)
        let res = await com(caixa).post("/vendas/finalizar").set("Idempotency-Key", chave).send({ total: 2100 })
        expect(res.status).toBe(422)
    })

    test("um pedido que falhou nao gasta a chave", async () => {
        await com(caixa).delete("/carrinho/limpar")
        let chave = novaChave()
        // carrinho vazio: falha
        await com(caixa).post("/vendas/finalizar").set("Idempotency-Key", chave).send({ total: 1400 }).expect(400)
        await encher(caixa)
        let res = await com(caixa).post("/vendas/finalizar").set("Idempotency-Key", chave).send({ total: 1400 })
        expect(res.status).toBe(201)
        expect(res.headers["idempotent-replayed"]).toBeUndefined()
    })

    test("a chave e de cada conta: outra pessoa nao recebe a venda de outra", async () => {
        await encher(caixa)
        let chave = novaChave()
        let minha = await com(caixa).post("/vendas/finalizar").set("Idempotency-Key", chave).send({ total: 1400 })
        await encher(admin)
        let outra = await com(admin).post("/vendas/finalizar").set("Idempotency-Key", chave).send({ total: 1400 })
        expect(outra.status).toBe(201)
        expect(outra.headers["idempotent-replayed"]).toBeUndefined()
        expect(outra.body.venda.venda_id).not.toBe(minha.body.venda.venda_id)
    })

    test("uma chave mal feita da 400", async () => {
        let res = await com(caixa).post("/vendas/finalizar").set("Idempotency-Key", "curta").send({})
        expect(res.status).toBe(400)
    })

    test("sem chave tudo funciona como antes", async () => {
        await encher(caixa)
        let res = await com(caixa).post("/vendas/finalizar").send({ total: 1400 })
        expect(res.status).toBe(201)
    })
})
