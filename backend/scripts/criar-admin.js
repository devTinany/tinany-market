const conexao = require("../database/conexao")
const { criarUsuario } = require("../servicos/usuarioService")
const abrirPerguntas = require("./perguntar")

async function criarAdmin() {
    let { perguntar, perguntarSenha, fechar } = abrirPerguntas()
    try {
        let nome = await perguntar("Nome: ")
        let email = await perguntar("Email: ")
        let senha = await perguntarSenha("Senha (minimo 8 caracteres): ")
        let confirmar = await perguntarSenha("Repetir a senha: ")

        if (!nome || !email.includes("@")) throw new Error("nome ou email invalido")
        if (senha.length < 8) throw new Error("a senha deve ter pelo menos 8 caracteres")
        if (senha !== confirmar) throw new Error("as senhas nao sao iguais")

        await criarUsuario(nome, email, senha, "admin")
        console.log("Admin criado: " + email)
    } catch (erro) {
        console.error(erro.code === "ER_DUP_ENTRY" ? "Ja existe uma conta com esse email" : "Erro: " + erro.message)
        process.exitCode = 1
    } finally {
        fechar()
        await conexao.end()
    }
}

criarAdmin()
