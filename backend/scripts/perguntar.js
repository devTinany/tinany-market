const readline = require("readline/promises")
const { Writable } = require("stream")

// perguntas no terminal; nas senhas nao mostra o que se escreve
function abrirPerguntas() {
    let esconder = false
    let acabou = false
    let saida = new Writable({
        write(texto, codificacao, fim) {
            if (!esconder) process.stdout.write(texto)
            fim()
        }
    })
    let rl = readline.createInterface({ input: process.stdin, output: saida, terminal: Boolean(process.stdin.isTTY) })
    rl.on("close", () => {
        if (!acabou) process.exit(1)
    })

    return {
        perguntar: async (texto) => (await rl.question(texto)).trim(),
        async perguntarSenha(texto) {
            process.stdout.write(texto)
            esconder = true
            let senha = await rl.question("")
            esconder = false
            process.stdout.write("\n")
            return senha
        },
        fechar() {
            acabou = true
            rl.close()
        }
    }
}

module.exports = abrirPerguntas
