const conexao = require("../database/conexao")
const { com, entrar } = require("./ajuda")
const { calcular } = require("../servicos/previsaoService")

const hoje = new Date("2026-12-22T10:00:00Z")
const linha = (dados) => ({ estoque: 20, estoque_minimo: 5, q_semana: 0, q_janela: 0, idade: 60, dias_com_vendas: 0, ...dados })

describe("previsao: as contas", () => {
    test("vendas iguais todos os dias: media certa e dias que faltam", () => {
        // 2 por dia: 14 na semana, 56 em 28 dias
        let p = calcular(linha({ q_semana: 14, q_janela: 56, dias_com_vendas: 28 }), 14, hoje)
        expect(p.media_diaria).toBe(2)
        expect(p.dias_restantes).toBe(10)
        expect(p.acaba_em).toBe("2027-01-01")
        expect(p.tendencia).toBe("estável")
        expect(p.confianca).toBe("alta")
        expect(p.comprar).toBe(true)
    })

    test("a sugestao cobre os dias pedidos e ainda deixa o minimo", () => {
        // 2 por dia x 14 dias = 28, mais 5 de minimo, menos os 20 que ha = 13
        let p = calcular(linha({ q_semana: 14, q_janela: 56, dias_com_vendas: 28 }), 14, hoje)
        expect(p.sugestao).toBe(13)
    })

    test("a ultima semana pesa mais: vendas a subir aparecem logo", () => {
        // semana: 7 por dia; mes: 3 por dia
        let p = calcular(linha({ q_semana: 49, q_janela: 84, dias_com_vendas: 28 }), 14, hoje)
        expect(p.media_diaria).toBe(5.4)
        expect(p.tendencia).toBe("a subir")
    })

    test("vendas a descer", () => {
        let p = calcular(linha({ q_semana: 3, q_janela: 56, dias_com_vendas: 20 }), 14, hoje)
        expect(p.tendencia).toBe("a descer")
    })

    test("produto novo: a media usa so os dias que ja existem", () => {
        // vendeu 9 em 3 dias: 3 por dia, nao 9 a dividir por 28
        let p = calcular(linha({ q_semana: 9, q_janela: 9, idade: 3, dias_com_vendas: 3 }), 14, hoje)
        expect(p.media_diaria).toBe(3)
        expect(p.confianca).toBe("baixa")
    })

    test("sem vendas nao ha previsao nem sugestao", () => {
        let p = calcular(linha({}), 14, hoje)
        expect(p.dias_restantes).toBeNull()
        expect(p.sugestao).toBe(0)
        expect(p.comprar).toBe(false)
    })

    test("stock esgotado acaba hoje", () => {
        let p = calcular(linha({ estoque: 0, q_semana: 14, q_janela: 56, dias_com_vendas: 28 }), 14, hoje)
        expect(p.dias_restantes).toBe(0)
        expect(p.comprar).toBe(true)
    })

    test("com muito stock nao manda comprar", () => {
        let p = calcular(linha({ estoque: 500, q_semana: 14, q_janela: 56, dias_com_vendas: 28 }), 14, hoje)
        expect(p.sugestao).toBe(0)
        expect(p.comprar).toBe(false)
    })
})

describe("previsao: a rota", () => {
    let admin, caixa, produto

    beforeAll(async () => {
        admin = await entrar("admin@teste.ao")
        caixa = await entrar("caixa@teste.ao")
        let res = await com(admin).post("/produtos").send({ nome: "Pao", preco: 100, preco_custo: 60, estoque: 60, estoque_minimo: 4 })
        produto = res.body.produto.id
        // 3 pao por dia nos ultimos 10 dias, uma venda por dia, com a data mudada para tras
        for (let dia = 0; dia < 10; dia++) {
            await com(caixa).delete("/carrinho/limpar")
            await com(caixa).post("/carrinho/adicionar").send({ produto_id: produto, quantidade: 3 }).expect(200)
            let venda = (await com(caixa).post("/vendas/finalizar").send({})).body.venda.venda_id
            await conexao.query("update vendas set data_venda = curdate() - interval ? day + interval 12 hour where id = ?", [dia, venda])
        }
        // uma venda cancelada nao conta
        await com(caixa).post("/carrinho/adicionar").send({ produto_id: produto, quantidade: 5 }).expect(200)
        let cancelada = (await com(caixa).post("/vendas/finalizar").send({})).body.venda.venda_id
        await com(admin).post(`/vendas/${cancelada}/cancelar`).send({ motivo: "teste" }).expect(200)
    })

    afterAll(() => conexao.end())

    test("calcula pelo que se vendeu de verdade", async () => {
        let res = await com(admin).get("/produtos/previsao")
        expect(res.status).toBe(200)
        let pao = res.body.produtos.find((p) => p.id === produto)
        let [[{ estoque }]] = await conexao.query("select estoque from produtos where id = ?", [produto])
        expect(pao.estoque).toBe(estoque)
        expect(pao.media_diaria).toBe(3)
        expect(pao.confianca).toBe("alta")
        // 3 por dia x 14 + 4 de minimo - stock
        expect(pao.sugestao).toBe(Math.max(0, 3 * 14 + 4 - estoque))
        expect(pao.custo_sugestao).toBe(pao.sugestao * 60)
    })

    test("o que acaba primeiro aparece primeiro", async () => {
        let { produtos } = (await com(admin).get("/produtos/previsao")).body
        let dias = produtos.map((p) => p.dias_restantes).filter((d) => d !== null)
        expect(dias).toEqual([...dias].sort((a, b) => a - b))
    })

    test("so=comprar deixa so os que acabam dentro da cobertura", async () => {
        let { produtos } = (await com(admin).get("/produtos/previsao?so=comprar&cobertura=7")).body
        expect(produtos.every((p) => p.comprar && p.dias_restantes <= 7)).toBe(true)
    })

    test("quem nao e administrador nao ve o custo", async () => {
        let { produtos } = (await com(caixa).get("/produtos/previsao")).body
        expect(produtos.some((p) => "custo_sugestao" in p)).toBe(false)
    })

    test("cobertura fora dos limites da 400", async () => {
        expect((await com(admin).get("/produtos/previsao?cobertura=0")).status).toBe(400)
        expect((await com(admin).get("/produtos/previsao?cobertura=abc")).status).toBe(400)
    })
})
