const http = require("http")

const dados = JSON.stringify({
    nome: "Produto Teste",
    preco: 1000,
    estoque: 10
})
const opcoes = {
    hostname: "localhost",
    port: 3000,
    path: "/produtos",
    method: "POST",
    headers: {
        Authorization: "Bearer TOKEN",

        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(dados)
    }
}

const req = http.request(opcoes, (res) => {
    let resposta = ""

    res.on("data", (parte) => {
        resposta += parte
    })

    res.on("end", () => {
        console.log("Status:", res.statusCode)
        console.log("Resposta:", resposta)
    })
})

req.on("error", (erro) => {
    console.log("Erro:", erro.message)
})

req.write(dados)
req.end()