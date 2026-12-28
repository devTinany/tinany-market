const bcrypt = require("bcrypt")
const conexao = require("../database/conexao")
const { senhaValida } = require("../servicos/validar")
const { garantirTabela, apagarRecuperacoes } = require("../servicos/recuperacaoService")
const abrirPerguntas = require("./perguntar")

// muda a senha de uma conta sem precisar do email, e termina as sessoes dela
async function novaSenha() {
    let { perguntar, perguntarSenha, fechar } = abrirPerguntas()
    try {
        let email = await perguntar("Email da conta: ")
        let [[conta]] = await conexao.query("select id, nome from usuarios where email = ?", [email])
        if (!conta) throw new Error("nao ha nenhuma conta com esse email")

        let senha = await perguntarSenha("Senha nova (minimo 8 caracteres): ")
        let confirmar = await perguntarSenha("Repetir a senha: ")
        fechar()
        if (senha.length < 8 || !senhaValida(senha)) throw new Error("a senha deve ter entre 8 e 72 caracteres")
        if (senha !== confirmar) throw new Error("as senhas nao sao iguais")

        await conexao.query("update usuarios set senha = ? where id = ?", [await bcrypt.hash(senha, 10), conta.id])
        await conexao.query("delete from sessoes where usuario_id = ?", [conta.id])
        await garantirTabela()
        await apagarRecuperacoes(conexao, conta.id)
        console.log("Senha mudada: " + conta.nome)
    } catch (erro) {
        console.error("Erro: " + erro.message)
        process.exitCode = 1
    } finally {
        fechar()
        await conexao.end()
    }
}

novaSenha()
