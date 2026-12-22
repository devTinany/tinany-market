const conexao = require("../database/conexao")
const { app, com, entrar } = require("./ajuda")

let servidor, base, caixa, admin

beforeAll(async () => {
    servidor = app.listen(0)
    await new Promise((r) => servidor.once("listening", r))
    base = `http://127.0.0.1:${servidor.address().port}`
    caixa = await entrar("caixa@teste.ao")
    admin = await entrar("admin@teste.ao")
})

afterAll(async () => {
    servidor.closeAllConnections()
    await new Promise((r) => servidor.close(r))
    await conexao.end()
})

// abre a ligacao de avisos e vai juntando o que chega
async function ligar(token) {
    let controlo = new AbortController()
    let res = await fetch(`${base}/eventos`, { headers: { Authorization: `Bearer ${token}` }, signal: controlo.signal })
    let recebidos = []
    let leitor = res.body?.getReader()
    let texto = ""
    let ler = async () => {
        try {
            for (;;) {
                let { value, done } = await leitor.read()
                if (done) return
                texto += Buffer.from(value).toString()
                let blocos = texto.split("\n\n")
                texto = blocos.pop()
                for (let bloco of blocos) {
                    let evento = /^event: (.+)$/m.exec(bloco)?.[1]
                    let dados = /^data: (.+)$/m.exec(bloco)?.[1]
                    if (evento) recebidos.push({ evento, dados: dados && JSON.parse(dados) })
                }
            }
        } catch {
            // a ligacao foi fechada
        }
    }
    let lendo = leitor ? ler() : Promise.resolve()
    let esperar = async (condicao, ms = 3000) => {
        let fim = Date.now() + ms
        while (Date.now() < fim) {
            if (recebidos.some(condicao)) return true
            await new Promise((r) => setTimeout(r, 25))
        }
        return false
    }
    let fechar = async () => { controlo.abort(); await lendo }
    return { res, recebidos, esperar, fechar, lendo }
}

describe("tempo real", () => {
    test("sem sessao nao abre", async () => {
        let res = await fetch(`${base}/eventos`)
        expect(res.status).toBe(401)
    })

    test("ao ligar chega a confirmacao", async () => {
        let ligacao = await ligar(admin)
        expect(ligacao.res.status).toBe(200)
        expect(ligacao.res.headers.get("content-type")).toContain("text/event-stream")
        expect(await ligacao.esperar((e) => e.evento === "ligado")).toBe(true)
        await ligacao.fechar()
    })

    test("uma venda avisa o painel de vendas e de stock", async () => {
        let ligacao = await ligar(admin)
        await ligacao.esperar((e) => e.evento === "ligado")

        await com(caixa).delete("/carrinho/limpar")
        await com(caixa).post("/carrinho/adicionar").send({ produto_id: 1, quantidade: 1 }).expect(200)
        await com(caixa).post("/vendas/finalizar").send({}).expect(201)

        expect(await ligacao.esperar((e) => e.evento === "mudanca" && e.dados.tipo === "vendas")).toBe(true)
        expect(await ligacao.esperar((e) => e.evento === "mudanca" && e.dados.tipo === "stock")).toBe(true)
        await ligacao.fechar()
    })

    test("o aviso nao leva dados da venda, so o que mudou", async () => {
        let ligacao = await ligar(caixa)
        await ligacao.esperar((e) => e.evento === "ligado")
        await com(admin).post("/produtos/1/entrada").send({ quantidade: 5, motivo: "chegou mercadoria" }).expect(200)
        await ligacao.esperar((e) => e.evento === "mudanca")
        let aviso = ligacao.recebidos.find((e) => e.evento === "mudanca")
        expect(Object.keys(aviso.dados).sort()).toEqual(["em", "tipo"])
        await ligacao.fechar()
    })

    test("um pedido recusado nao avisa ninguem", async () => {
        let ligacao = await ligar(admin)
        await ligacao.esperar((e) => e.evento === "ligado")
        let operador = await entrar("operador@teste.ao")
        await com(operador).post("/vendas/finalizar").send({}).expect(403)
        expect(await ligacao.esperar((e) => e.evento === "mudanca", 400)).toBe(false)
        await ligacao.fechar()
    })

    test("depois de sair a ligacao fecha sozinha", async () => {
        let token = await entrar("caixa@teste.ao")
        // a verificacao corre de 25 em 25 segundos; aqui de 200 em 200 milissegundos
        process.env.EVENTOS_BATIDA = "200"
        let ligacao = await ligar(token)
        delete process.env.EVENTOS_BATIDA
        await ligacao.esperar((e) => e.evento === "ligado")
        await com(token).post("/logout").expect(200)
        let fechou = await Promise.race([ligacao.lendo.then(() => true), new Promise((r) => setTimeout(() => r(false), 3000))])
        expect(fechou).toBe(true)
    })

    test("no maximo 5 ligacoes por conta", async () => {
        let token = await entrar("operador@teste.ao")
        let ligacoes = []
        for (let i = 0; i < 5; i++) ligacoes.push(await ligar(token))
        let sexta = await fetch(`${base}/eventos`, { headers: { Authorization: `Bearer ${token}` } })
        expect(sexta.status).toBe(429)
        for (let l of ligacoes) await l.fechar()
    })
})
