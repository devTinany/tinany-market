require("dotenv").config()
const { ligarCopias } = require("./servicos/copiaService")
const { ligada, ligarDemonstracao } = require("./servicos/demoService")

if (!process.env.JWT_SECRET) {
    console.error("falta o JWT_SECRET no .env")
    process.exit(1)
}
// uma chave curta adivinha-se depressa
if (process.env.JWT_SECRET.length < 32) {
    console.warn("aviso: o JWT_SECRET devia ter pelo menos 32 caracteres")
}

const app = require("./app")

const porta = process.env.PORT || 3000
// fila de espera grande, para quando chegam muitas ligacoes ao mesmo tempo
app.listen({ port: porta, host: process.env.HOST || undefined, backlog: 4096 }, (erro) => {
    if (erro) {
        console.error(erro.code === "EADDRINUSE" ? "a porta " + porta + " já está a ser usada" : erro.message)
        process.exit(1)
    }
    console.log("Servidor ligado na porta " + porta)
    // na demonstracao os dados voltam ao inicio, nao e preciso guardar copias
    if (ligada()) ligarDemonstracao()
    else ligarCopias()
})
