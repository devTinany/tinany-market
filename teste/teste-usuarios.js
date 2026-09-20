const http = require("http")

const opcoes = {
    hostname: "localhost",
    port: 3000,
    path: "/usuarios/3",
    method: "DELETE",
    headers: {
        
        Authorization: "Bearer TOKEN"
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


req.end()
