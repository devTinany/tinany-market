const conexao = require("../database/conexao")
const { com, entrar } = require("./ajuda")

let admin, caixa, produto

// o registo mais recente de uma linha
async function ultimo(tabela, id) {
    let res = await com(admin).get(`/auditoria?tabela=${tabela}&registo_id=${id}&limite=1`)
    expect(res.status).toBe(200)
    return res.body.registos[0]
}

beforeAll(async () => {
    admin = await entrar("admin@teste.ao")
    caixa = await entrar("caixa@teste.ao")
    // um produto so destes testes, para nao mexer nos das vendas
    let res = await com(admin).post("/produtos").send({ nome: "Oleo 1L", preco: 800, estoque: 10 })
    produto = res.body.produto.id
})

afterAll(() => conexao.end())

describe("auditoria", () => {
    test("criar um produto fica registado com quem o criou", async () => {
        let res = await com(admin).post("/produtos").send({ nome: "Feijao 1kg", preco: 900, estoque: 12 })
        expect(res.status).toBe(201)
        let registo = await ultimo("produtos", res.body.produto.id)
        expect(registo.acao).toBe("criar")
        expect(registo.usuario_nome).toBe("Admin")
        expect(registo.antes).toBeNull()
        expect(registo.depois.nome).toBe("Feijao 1kg")
    })

    test("mudar o preco guarda so o que mudou, com o antes e o depois", async () => {
        let res = await com(admin).put(`/produtos/${produto}`).send({ nome: "Oleo 1L", preco: 750 })
        expect(res.status).toBe(200)
        let registo = await ultimo("produtos", produto)
        expect(registo.acao).toBe("editar")
        expect(Number(registo.antes.preco)).toBe(800)
        expect(Number(registo.depois.preco)).toBe(750)
        expect(registo.depois.nome).toBeUndefined()
    })

    test("um acerto de stock guarda o stock de antes e o motivo", async () => {
        let [[{ estoque }]] = await conexao.query("select estoque from produtos where id = ?", [produto])
        let res = await com(admin).post(`/produtos/${produto}/ajuste`).send({ quantidadeFinal: 3, motivo: "contagem do fim do mes" })
        expect(res.status).toBe(200)
        let registo = await ultimo("produtos", produto)
        expect(registo.acao).toBe("acerto de stock")
        expect(registo.antes.estoque).toBe(estoque)
        expect(registo.depois.estoque).toBe(3)
        expect(registo.motivo).toBe("contagem do fim do mes")
    })

    test("guardar sem mudar nada nao cria registo", async () => {
        let antes = (await com(admin).get(`/auditoria?tabela=produtos&registo_id=${produto}`)).body.total
        await com(admin).put(`/produtos/${produto}`).send({ nome: "Oleo 1L", preco: 750 }).expect(200)
        let depois = (await com(admin).get(`/auditoria?tabela=produtos&registo_id=${produto}`)).body.total
        expect(depois).toBe(antes)
    })

    test("a senha nunca fica no registo, so que mudou", async () => {
        let nova = await com(admin).post("/usuarios").send({ nome: "Nova", email: "nova@teste.ao", senha: "Senha123!", nivel_acesso_id: 3 })
        expect(nova.status).toBe(201)
        let criado = await ultimo("usuarios", nova.body.id)
        expect(criado.depois.senha).toBeUndefined()

        await com(admin).put(`/usuarios/${nova.body.id}`).send({ nome: "Nova", email: "nova@teste.ao", senha: "OutraSenha1", nivel_acesso_id: 3, bloqueado: false }).expect(200)
        let editado = await ultimo("usuarios", nova.body.id)
        expect(editado.depois.senha).toBe("(alterada)")
        expect(JSON.stringify(editado)).not.toContain("$2b$")
    })

    test("apagar guarda como estava antes", async () => {
        let res = await com(admin).post("/produtos").send({ nome: "Para apagar", preco: 100, estoque: 1 })
        let id = res.body.produto.id
        await com(admin).delete(`/produtos/${id}`).expect(200)
        let registo = await ultimo("produtos", id)
        expect(registo.acao).toBe("apagar")
        expect(registo.antes.nome).toBe("Para apagar")
        expect(registo.depois).toBeNull()
    })

    test("mudar uma permissao fica registado", async () => {
        let corpo = { nivel_acesso_id: 3, modulo: "relatorios", acao: "ver", permitido: true }
        await com(admin).put("/permissoes").send(corpo).expect(200)
        let res = await com(admin).get("/auditoria?tabela=permissoes&limite=1")
        let registo = res.body.registos[0]
        expect(registo.antes.permitido).toBe(0)
        expect(registo.depois.permitido).toBe(1)
        await com(admin).put("/permissoes").send({ ...corpo, permitido: false }).expect(200)
    })

    test("um pedido recusado nao cria registo", async () => {
        let antes = (await com(admin).get("/auditoria")).body.total
        await com(caixa).post("/produtos").send({ nome: "Nao deixa", preco: 100, estoque: 1 }).expect(403)
        await com(admin).put("/produtos/999999").send({ nome: "Nao existe", preco: 100 }).expect(404)
        expect((await com(admin).get("/auditoria")).body.total).toBe(antes)
    })

    test("so o administrador pode ler a auditoria", async () => {
        let res = await com(caixa).get("/auditoria")
        expect(res.status).toBe(403)
    })

    test("filtros errados dao 400", async () => {
        expect((await com(admin).get("/auditoria?tabela=sessoes")).status).toBe(400)
        expect((await com(admin).get("/auditoria?inicio=ontem")).status).toBe(400)
    })
})
