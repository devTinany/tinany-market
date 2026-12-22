const conexao = require("../database/conexao")
const { com, entrar } = require("./ajuda")

let caixa

async function stock(id) {
    let [[p]] = await conexao.query("select estoque from produtos where id = ?", [id])
    return p.estoque
}

beforeAll(async () => {
    caixa = await entrar("caixa@teste.ao")
})

afterAll(() => conexao.end())

describe("vendas", () => {
    test("nao se vende mais do que ha em stock", async () => {
        let res = await com(caixa).post("/carrinho/adicionar").send({ produto_id: 2, quantidade: 999 })
        expect(res.status).toBe(400)
    })

    test("carrinho vazio nao fecha venda", async () => {
        let res = await com(caixa).post("/vendas/finalizar").send({})
        expect(res.status).toBe(400)
    })

    test("uma venda tira do stock e fica registada", async () => {
        let antes = await stock(1)
        await com(caixa).post("/carrinho/adicionar").send({ produto_id: 1, quantidade: 3 }).expect(200)
        await com(caixa).post("/carrinho/adicionar").send({ codigo_barras: "1002", quantidade: 2 }).expect(200)

        let res = await com(caixa).post("/vendas/finalizar").send({ total: 3 * 1500 + 2 * 800 })
        expect(res.status).toBe(201)
        let { venda_id } = res.body.venda

        expect(await stock(1)).toBe(antes - 3)
        let [itens] = await conexao.query("select * from itens_venda where venda_id = ?", [venda_id])
        expect(itens).toHaveLength(2)
        let [movs] = await conexao.query("select * from movimentacoes_estoque where tipo = 'venda' and produto_id = 1")
        expect(movs.at(-1).estoque_novo).toBe(antes - 3)

        // o carrinho fica vazio depois da venda
        let carrinho = await com(caixa).get("/carrinho")
        expect(carrinho.body.itens).toHaveLength(0)
    })

    test("total diferente do que a pessoa viu da 409", async () => {
        await com(caixa).post("/carrinho/adicionar").send({ produto_id: 1, quantidade: 1 }).expect(200)
        let res = await com(caixa).post("/vendas/finalizar").send({ total: 1 })
        expect(res.status).toBe(409)
        await com(caixa).delete("/carrinho/limpar")
    })

    test("se o stock acabar a meio, a venda nao fica gravada", async () => {
        let [[{ n: antes }]] = await conexao.query("select count(*) as n from vendas")
        await com(caixa).post("/carrinho/adicionar").send({ produto_id: 1, quantidade: 1 }).expect(200)
        await com(caixa).post("/carrinho/adicionar").send({ produto_id: 2, quantidade: 4 }).expect(200)
        // outra caixa vendeu o leite entretanto
        await conexao.query("update produtos set estoque = 1 where id = 2")
        let arroz = await stock(1)

        let res = await com(caixa).post("/vendas/finalizar").send({})
        expect(res.status).toBe(400)

        let [[{ n: depois }]] = await conexao.query("select count(*) as n from vendas")
        expect(depois).toBe(antes)
        expect(await stock(1)).toBe(arroz)
        expect(await stock(2)).toBe(1)
    })
})
