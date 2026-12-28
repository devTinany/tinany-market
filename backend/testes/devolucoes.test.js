const conexao = require("../database/conexao")
const { com, entrar } = require("./ajuda")

let admin, caixa, arroz, leite, cliente

const stock = async (id) => (await conexao.query("select estoque from produtos where id = ?", [id]))[0][0].estoque
const caixaTem = async () => Number((await conexao.query(
    `select c.valor_inicial + coalesce(sum(if(m.tipo = 'entrada', m.valor, -m.valor)), 0) as v from caixas c
     left join movimentos_caixa m on m.caixa_id = c.id where c.status = 'aberto' and c.usuario_id = (select id from usuarios where email = 'admin@teste.ao') group by c.id`))[0][0].v)

// 3 arroz + 2 leite = 6100
async function vender(pagamentos = [{ metodo: "dinheiro", valor_pago: 7000 }], desconto = 0, clienteId = null) {
    await com(admin).post("/carrinho/adicionar").send({ produto_id: arroz, quantidade: 3 }).expect(200)
    await com(admin).post("/carrinho/adicionar").send({ produto_id: leite, quantidade: 2 }).expect(200)
    if (desconto) await com(admin).post("/carrinho/desconto").send({ desconto }).expect(200)
    let res = await com(admin).post("/vendas/finalizar").send({ cliente_id: clienteId }).expect(201)
    let id = res.body.venda.venda_id
    if (pagamentos) await com(admin).post(`/vendas/${id}/pagar`).send({ pagamentos }).expect(200)
    return ver(id)
}
const ver = async (id) => (await com(admin).get(`/vendas/${id}`).expect(200)).body
const item = (venda, produto) => venda.itens.find(i => i.produto_id === produto)
const devolver = (id, itens, extra = {}) => com(admin).post(`/vendas/${id}/devolver`).send({ itens, motivo: "trocou de ideia", ...extra })

beforeAll(async () => {
    admin = await entrar("admin@teste.ao")
    caixa = await entrar("caixa@teste.ao")
    let criar = async (nome, preco, preco_custo) => (await conexao.query("insert into produtos set ?", [{ nome, preco, preco_custo, estoque: 500, iva: 14 }]))[0].insertId
    arroz = await criar("Arroz devolver", 1500, 1000)
    leite = await criar("Leite devolver", 800, 500)
    cliente = (await conexao.query("insert into clientes (nome) values ('Cliente devolver')"))[0].insertId
    await conexao.query("update configuracoes_loja set iva_ligado = 1, iva = 14")
    await com(admin).post("/caixa/abrir").send({ valor_inicial: 20000 })
})

afterAll(async () => {
    await conexao.query("update configuracoes_loja set iva_ligado = 0")
    await conexao.end()
})

describe("devolver parte de uma venda", () => {
    test("a venda fica com o resto, o stock volta e o dinheiro sai do caixa", async () => {
        let venda = await vender(undefined, 0, cliente)
        let [antes, dinheiro] = [await stock(arroz), await caixaTem()]

        let res = await devolver(venda.id, [{ item_id: item(venda, arroz).id, quantidade: 1 }])
        expect(res.status).toBe(200)
        expect(res.body.resultado).toMatchObject({ valor: 1500, dinheiro: 1500, total: 4600 })
        expect(await stock(arroz)).toBe(antes + 1)
        expect(await caixaTem()).toBe(dinheiro - 1500)

        let depois = await ver(venda.id)
        expect(Number(depois.total)).toBe(4600)
        expect(item(depois, arroz).quantidade).toBe(2)
        expect(depois.devolucoes).toHaveLength(1)
        let [[c]] = await conexao.query("select pontos, total_compras from clientes where id = ?", [cliente])
        expect([c.pontos, Number(c.total_compras)]).toEqual([4, 4600])
        let [[v]] = await conexao.query("select custo, total_iva from vendas where id = ?", [venda.id])
        expect([Number(v.custo), Number(v.total_iva)]).toEqual([3000, 564.91])
    })

    test("com desconto devolve-se so o que foi pago, e a soma fica certa", async () => {
        let venda = await vender([{ metodo: "dinheiro", valor_pago: 5490 }], 610)
        let res = await devolver(venda.id, [{ item_id: item(venda, leite).id, quantidade: 2 }])
        expect(res.body.resultado.valor).toBe(1440)
        let depois = await ver(venda.id)
        expect(Number(depois.total)).toBe(4050)
        expect(Number(depois.desconto)).toBe(450)
        expect(depois.itens).toHaveLength(1)
    })

    test("pago com cartao nao mexe no caixa", async () => {
        let venda = await vender([{ metodo: "cartao", valor_pago: 6100 }])
        let dinheiro = await caixaTem()
        let res = await devolver(venda.id, [{ item_id: item(venda, leite).id, quantidade: 1 }])
        expect(res.body.resultado).toMatchObject({ valor: 800, dinheiro: 0 })
        expect(await caixaTem()).toBe(dinheiro)
        let depois = await ver(venda.id)
        expect(depois.pagamentos.reduce((acc, p) => acc + Number(p.valor_pago) - Number(p.troco), 0)).toBe(5300)
    })

    test("produto estragado nao volta ao stock", async () => {
        let venda = await vender()
        let antes = await stock(leite)
        await devolver(venda.id, [{ item_id: item(venda, leite).id, quantidade: 1 }], { volta_ao_stock: false }).expect(200)
        expect(await stock(leite)).toBe(antes)
    })

    test("cancelar depois devolve so o que ainda faltava", async () => {
        let antes = [await stock(arroz), await caixaTem()]
        let venda = await vender()
        await devolver(venda.id, [{ item_id: item(venda, arroz).id, quantidade: 2 }]).expect(200)
        await com(admin).post(`/vendas/${venda.id}/cancelar`).send({ motivo: "engano" }).expect(200)
        expect([await stock(arroz), await caixaTem()]).toEqual(antes)
    })

    test("pedidos errados nao passam", async () => {
        let venda = await vender()
        let a = item(venda, arroz).id, l = item(venda, leite).id
        for (let itens of [[], [{ item_id: a, quantidade: 0 }], [{ item_id: a, quantidade: 4 }], [{ item_id: 999999, quantidade: 1 }],
            [{ item_id: a, quantidade: 1 }, { item_id: a, quantidade: 1 }], [{ item_id: a, quantidade: 3 }, { item_id: l, quantidade: 2 }]]) {
            expect((await devolver(venda.id, itens)).status).toBe(400)
        }
        expect((await devolver(venda.id, [{ item_id: a, quantidade: 1 }], { motivo: " " })).status).toBe(400)
        expect(Number((await ver(venda.id)).total)).toBe(6100)
    })

    test("so numa venda paga e so com permissao", async () => {
        let venda = await vender(null)
        let itens = [{ item_id: item(venda, arroz).id, quantidade: 1 }]
        expect((await devolver(venda.id, itens)).status).toBe(400)
        expect((await com(caixa).post(`/vendas/${venda.id}/devolver`).send({ itens, motivo: "x" })).status).toBe(403)
    })

    test("o recibo mostra o que foi devolvido", async () => {
        let venda = await vender()
        await devolver(venda.id, [{ item_id: item(venda, arroz).id, quantidade: 1 }]).expect(200)
        let res = await com(admin).get(`/vendas/${venda.id}/recibo`)
        expect(res.text).toContain("devolvido")
        await com(admin).get(`/vendas/${venda.id}/recibo/pdf`).expect(200)
    })
})
