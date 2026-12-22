const fs = require("fs")
const path = require("path")
const conexao = require("../database/conexao")
const { request, app } = require("./ajuda")
const documentacao = require("../docs/openapi")

afterAll(() => conexao.end())

const pasta = path.join(__dirname, "..")
const ler = (ficheiro) => fs.readFileSync(path.join(pasta, ficheiro), "utf8")

// todas as rotas que existem no codigo, no formato da documentacao: "post /vendas/{id}/pagar"
function rotasDoCodigo() {
    let rotas = new Set()
    let juntar = (base, ficheiro) => {
        let codigo = ler(ficheiro)
        for (let [, metodo, caminho] of codigo.matchAll(/router\.(get|post|put|delete)\("([^"]*)"/g)) {
            let completo = (base + caminho).replace(/\/+$/, "").replace(/:(\w+)/g, "{$1}") || "/"
            rotas.add(`${metodo} ${completo}`)
        }
        // as rotas de imagem juntam-se a alguns modulos
        if (/rotasImagem\(router, "/.test(codigo)) juntar(base, "routes/imagens.js")
    }
    for (let [, base, nome] of ler("app.js").matchAll(/app\.use\("([^"]*)",.*require\("\.\/routes\/(\w+)"\)\)/g)) {
        juntar(base === "/" ? "" : base, `routes/${nome}.js`)
    }
    return rotas
}

function rotasDocumentadas() {
    let rotas = new Set()
    for (let [caminho, metodos] of Object.entries(documentacao.paths)) {
        for (let metodo of Object.keys(metodos)) rotas.add(`${metodo} ${caminho}`)
    }
    return rotas
}

describe("documentacao da api", () => {
    test("todas as rotas do codigo estao documentadas", () => {
        let documentadas = rotasDocumentadas()
        let faltam = [...rotasDoCodigo()].filter(r => !documentadas.has(r))
        expect(faltam).toEqual([])
    })

    test("nao ha rotas documentadas que ja nao existem", () => {
        let existem = rotasDoCodigo()
        let aMais = [...rotasDocumentadas()].filter(r => !existem.has(r))
        expect(aMais).toEqual([])
    })

    test("cada parametro do caminho esta descrito", () => {
        for (let [caminho, metodos] of Object.entries(documentacao.paths)) {
            let nomes = [...caminho.matchAll(/\{(\w+)\}/g)].map(m => m[1])
            for (let [metodo, rota] of Object.entries(metodos)) {
                let descritos = (rota.parameters || []).filter(p => p.in === "path").map(p => p.name)
                expect({ rota: `${metodo} ${caminho}`, parametros: descritos.sort() }).toEqual({ rota: `${metodo} ${caminho}`, parametros: nomes.sort() })
            }
        }
    })

    test("a pagina abre e o ficheiro json esta disponivel", async () => {
        let pagina = await request(app).get("/docs/")
        expect(pagina.status).toBe(200)
        expect(pagina.text).toContain("Tinany Market API")

        let ficheiro = await request(app).get("/docs/openapi.json")
        expect(ficheiro.status).toBe(200)
        expect(ficheiro.body.openapi).toBe("3.0.3")
    })
})
