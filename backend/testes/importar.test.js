const conexao = require("../database/conexao")
const { com, entrar } = require("./ajuda")

let admin, caixa
const importar = async (produtos, experimentar = false) => (await com(admin).post("/produtos/importar").send({ produtos, experimentar }).expect(200)).body.linhas
const ler = async (nome) => (await conexao.query("select * from produtos where nome = ?", [nome]))[0]

beforeAll(async () => {
    admin = await entrar("admin@teste.ao")
    caixa = await entrar("caixa@teste.ao")
})

afterAll(() => conexao.end())

describe("importar produtos", () => {
    const sumo = { nome: "Sumo importado", codigo_barras: "77001", preco: 450, preco_custo: 300, iva: 14, estoque: 12, categoria: "Bebidas novas", fornecedor: "Fornecedor novo" }

    test("experimentar nao grava nada", async () => {
        expect(await importar([sumo], true)).toEqual([{ estado: "novo" }])
        expect(await ler(sumo.nome)).toHaveLength(0)
        let [c] = await conexao.query("select id from categorias where nome = 'Bebidas novas'")
        expect(c).toHaveLength(0)
    })

    test("cria o produto, a categoria e o fornecedor", async () => {
        expect(await importar([sumo, { ...sumo, nome: "Agua importada", codigo_barras: "77002" }])).toEqual([{ estado: "novo" }, { estado: "novo" }])
        let [p] = await ler(sumo.nome)
        expect(p.estoque).toBe(12)
        let [c] = await conexao.query("select id from categorias where nome = 'Bebidas novas'")
        expect(c).toHaveLength(1)
        expect(p.categoria_id).toBe(c[0].id)
        let [movs] = await conexao.query("select * from movimentacoes_estoque where produto_id = ?", [p.id])
        expect(movs).toHaveLength(1)
        let [registo] = await conexao.query("select * from auditoria where acao = 'importar' and registo_id = ?", [p.id])
        expect(registo).toHaveLength(1)
    })

    test("o que ja existe muda, menos o stock", async () => {
        expect(await importar([sumo])).toEqual([{ estado: "igual" }])
        expect(await importar([{ nome: sumo.nome, codigo_barras: "77001", preco: 500, estoque: 99 }])).toEqual([{ estado: "mudar" }])
        let [p] = await ler(sumo.nome)
        expect([Number(p.preco), Number(p.preco_custo), p.estoque]).toEqual([500, 300, 12])
    })

    test("uma linha errada nao estraga as outras", async () => {
        let linhas = await importar([{ nome: "Sem preco" }, { nome: "Certo importado", preco: 100 }, { nome: "Mau iva", preco: 1, iva: 13 }, null])
        expect(linhas.map(l => l.estado)).toEqual(["erro", "novo", "erro", "erro"])
        expect(await ler("Certo importado")).toHaveLength(1)
    })

    test("duas importacoes ao mesmo tempo nao criam produtos repetidos", async () => {
        let lista = Array.from({ length: 20 }, (_, i) => ({ nome: `Ao mesmo tempo ${i}`, codigo_barras: `7800${i}`, preco: 100, estoque: 1 }))
        await Promise.all([importar(lista), importar(lista)])
        let [[{ n }]] = await conexao.query("select count(*) as n from produtos where nome like 'Ao mesmo tempo %'")
        expect(n).toBe(20)
    })

    test("so o administrador, e com limite de linhas", async () => {
        await com(caixa).post("/produtos/importar").send({ produtos: [sumo] }).expect(403)
        await com(admin).post("/produtos/importar").send({ produtos: [] }).expect(400)
        await com(admin).post("/produtos/importar").send({ produtos: Array(201).fill({ nome: "a", preco: 1 }) }).expect(400)
    })
})
