const fs = require("fs")
const path = require("path")
const ficheiro = path.join(__dirname, "..", ".env")
require("dotenv").config({ path: ficheiro, quiet: true })
const { criarTransporte } = require("../servicos/emailService")
const abrirPerguntas = require("./perguntar")

const valido = (email) => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(email)

// muda as linhas que ja existem e junta as que faltam
function guardarEnv(dados) {
    let linhas = []
    try {
        linhas = fs.readFileSync(ficheiro, "utf8").split(/\r?\n/)
    } catch (erro) {
        // ainda nao ha .env: comeca vazio
        if (erro.code !== "ENOENT") throw erro
    }
    while (linhas.at(-1) === "") linhas.pop()
    for (let [nome, valor] of Object.entries(dados)) {
        let aspas = ["'", '"', "`"].find(a => !String(valor).includes(a))
        if (!aspas) throw new Error("a senha tem aspas a mais para caber no .env")
        let linha = `${nome}=${aspas}${valor}${aspas}`
        let onde = linhas.findIndex(l => new RegExp(`^\\s*${nome}\\s*=`).test(l))
        if (onde >= 0) linhas[onde] = linha
        else linhas.push(linha)
    }
    fs.writeFileSync(ficheiro, linhas.join("\n") + "\n")
}

function explicar(erro, gmail) {
    if (erro.code === "EAUTH") {
        return gmail
            ? "o Gmail nao aceitou. Ve se as 16 letras sao desta conta de Gmail, ou apaga essa senha de aplicacao e cria outra"
            : "o servidor nao aceitou o email ou a senha"
    }
    if (["ECONNECTION", "ETIMEDOUT", "EDNS", "ESOCKET", "ECONNREFUSED"].includes(erro.code)) return "nao consegui ligar ao servidor de email. Ve a internet e o endereco"
    return erro.message
}

// a senha de aplicacao tem sempre 16 letras, assim ve-se logo se ficou mal colada
async function pedirSenhaGmail(perguntarSenha) {
    for (let i = 0; i < 3; i++) {
        let senha = (await perguntarSenha("Cola as 16 letras e carrega em Enter (nao aparecem no ecra): ")).replace(/[^\x21-\x7e]/g, "")
        if (/^[a-z]{16}$/i.test(senha)) {
            console.log("Recebi as 16 letras.")
            return senha
        }
        console.log(`Recebi ${senha.length} caracteres e tinham de ser 16 letras, sem numeros nem sinais. Tenta outra vez.`)
    }
    throw new Error("a senha de aplicacao nao ficou bem colada")
}

async function ligarEmail() {
    let { perguntar, perguntarSenha, fechar } = abrirPerguntas()
    let gmail = false
    try {
        console.log("Vamos ligar o email da loja. Nada fica guardado antes de o teste passar.\n")
        let email = await perguntar("Email que vai enviar as mensagens: ")
        if (!valido(email)) throw new Error("email invalido")

        gmail = /@(gmail|googlemail)\.com$/i.test(email)
        let servidor = "smtp.gmail.com"
        let porta = "465"
        if (gmail) {
            console.log("\nO Gmail precisa de uma senha de aplicacao. Cria-a em https://myaccount.google.com/apppasswords")
            console.log("(a verificacao em dois passos tem de estar ligada)\n")
        } else {
            servidor = await perguntar("Servidor de envio (SMTP): ")
            porta = (await perguntar("Porta [587]: ")) || "587"
            if (!servidor || !/^\d{2,5}$/.test(porta)) throw new Error("servidor ou porta invalidos")
        }
        let senha = gmail ? await pedirSenhaGmail(perguntarSenha) : await perguntarSenha("Senha (nao aparece enquanto escreves): ")
        if (!senha) throw new Error("falta a senha")

        let atual = process.env.FRONTEND_URL || "http://localhost:3001"
        let site = (await perguntar(`Endereco do site [${atual}]: `)) || atual
        if (!/^https?:\/\/[^\s"']+$/.test(site)) throw new Error("o endereco do site tem de comecar por http:// ou https://")

        let dados = {
            SMTP_HOST: servidor, SMTP_PORT: porta, SMTP_USER: email, SMTP_PASS: senha,
            SMTP_FROM: `Tinany Market <${email}>`, FRONTEND_URL: site.replace(/\/$/, "")
        }
        console.log("\nA enviar um email de teste para " + email + "...")
        await criarTransporte(dados).sendMail({
            from: dados.SMTP_FROM, to: email, subject: "Teste da Tinany Market",
            text: "Se estas a ler isto, o email da loja esta ligado."
        })
        guardarEnv(dados)
        console.log("Feito. Ve se o email chegou (tambem no spam) e reinicia o backend.")
    } catch (erro) {
        console.error("Erro: " + explicar(erro, gmail))
        console.error("Nao mudei nada.")
        process.exitCode = 1
    } finally {
        fechar()
    }
}

ligarEmail()
