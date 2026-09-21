const http = require("http")

let token = ""

function fazerLogin() {
    return new Promise((resolve, reject) => {
        const dados = JSON.stringify({
            email: "teste@mercado.com",
            senha: "123456"
        })
        const opcoes = {
            hostname: "localhost", port: 3000, path: "/login", method: "POST",
            headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(dados) }
        }
        const req = http.request(opcoes, (res) => {
            let r = ""
            res.on("data", (p) => { r += p })
            res.on("end", () => {
                try {
                    const json = JSON.parse(r)
                    resolve(json.token)
                } catch (e) {
                    reject("Erro no login: " + r)
                }
            })
        })
        req.on("error", (e) => reject(e.message))
        req.write(dados)
        req.end()
    })
}

function fazerPedido(method, path, dados = null) {
    return new Promise((resolve) => {
        const opcoes = {
            hostname: "localhost", port: 3000, path: path, method: method,
            headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" }
        }
        if (dados) {
            const body = JSON.stringify(dados)
            opcoes.headers["Content-Length"] = Buffer.byteLength(body)
            const req = http.request(opcoes, (res) => {
                let r = ""
                res.on("data", (p) => { r += p })
                res.on("end", () => resolve({ status: res.statusCode, body: r }))
            })
            req.on("error", (e) => resolve({ status: 0, body: e.message }))
            req.write(body)
            req.end()
        } else {
            const req = http.request(opcoes, (res) => {
                let r = ""
                res.on("data", (p) => { r += p })
                res.on("end", () => resolve({ status: res.statusCode, body: r }))
            })
            req.on("error", (e) => resolve({ status: 0, body: e.message }))
            req.end()
        }
    })
}

async function diagnostico() {
    console.log("DIAGNÓSTICO DO SISTEMA\n")

    // testar login
    console.log("1. Testar login...")
    try {
        token = await fazerLogin()
        console.log("   Login OK\n")
    } catch (e) {
        console.log("   Login FALHOU:", e)
        console.log("   - Verifica email/senha no ficheiro\n")
        return
    }

    // testar listar produtos
    console.log("2. Testar listar produtos...")
    let res2 = await fazerPedido("GET", "/produtos")
    console.log("   Status:", res2.status)
    if (res2.status === 200) {
        let produtos = JSON.parse(res2.body)
        console.log("   Produtos encontrados:", produtos.length)
        console.log("   IDs disponíveis:", produtos.map(p => p.id).join(", "))
    } else {
        console.log("   Erro:", res2.body.substring(0, 200))
    }
    console.log("")

    // testar se a rota de entrada existe
    console.log("3. Testar rota de entrada de estoque...")
    let res3 = await fazerPedido("POST", "/produtos/57/entrada", {
        quantidade: 10,
        motivo: "Teste de diagnóstico"
    })
    console.log("   Status:", res3.status)
    console.log("   Resposta:", res3.body.substring(0, 300))
    
    if (res3.status === 200) {
        console.log("   Rota de entrada funciona!")
    } else if (res3.status === 404) {
        console.log("   Rota NÃO encontrada!")
        console.log("   - A rota pode não estar no servidor.js")
        console.log("   - Ou o produto ID 57 não existe")
    } else if (res3.status === 500) {
        console.log("   Erro interno!")
        console.log("   - A função pode não estar exportada no produtoService.js")
    }
    console.log("")

    // testar histórico
    console.log("4. Testar rota de histórico...")
    let res4 = await fazerPedido("GET", "/produtos/57/historico")
    console.log("   Status:", res4.status)
    console.log("   Resposta:", res4.body.substring(0, 300))
    console.log("")

    console.log("Diagnóstico concluído!")
}

diagnostico()