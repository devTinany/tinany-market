const http = require("http")

const dados = JSON.stringify({
    email: "teste@mercado.com",
    senha: "123456"
})

const opcoes = {
    hostname: "localhost",
    port: 3000,
    path: "/login",
    method: "POST",
    headers: {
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