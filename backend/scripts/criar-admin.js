const readline = require("readline/promises")
const { Writable } = require("stream")
const conexao = require("../database/conexao")
const { criarUsuario } = require("../servicos/usuarioService")

// esconde o que se escreve na senha
let esconder = false
const saida = new Writable({
    write(texto, codificacao, fim) {
        if (!esconder) process.stdout.write(texto)
        fim()
    }
})

async function pedirSenha(rl, pergunta) {
    process.stdout.write(pergunta)
    esconder = true
    let senha = await rl.question("")
    esconder = false
    process.stdout.write("\n")
    return senha
}

async function criarAdmin() {
    let rl = readline.createInterface({ input: process.stdin, output: saida, terminal: Boolean(process.stdin.isTTY) })
    let acabou = false
    rl.on("close", () => {
        if (!acabou) process.exit(1)
    })
    try {
        let nome = (await rl.question("Nome: ")).trim()
        let email = (await rl.question("Email: ")).trim()
        let senha = await pedirSenha(rl, "Senha (minimo 8 caracteres): ")
        let confirmar = await pedirSenha(rl, "Repetir a senha: ")

        if (!nome || !email.includes("@")) throw new Error("nome ou email invalido")
        if (senha.length < 8) throw new Error("a senha deve ter pelo menos 8 caracteres")
        if (senha !== confirmar) throw new Error("as senhas nao sao iguais")

        await criarUsuario(nome, email, senha, "admin")
        console.log("Admin criado: " + email)
    } catch (erro) {
        console.error(erro.code === "ER_DUP_ENTRY" ? "Ja existe uma conta com esse email" : "Erro: " + erro.message)
        process.exitCode = 1
    } finally {
        acabou = true
        rl.close()
        await conexao.end()
    }
}

criarAdmin()
