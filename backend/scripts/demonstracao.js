const path = require("path")
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true })
const conexao = require("../database/conexao")
const { reporDemonstracao } = require("../servicos/demoService")
const abrirPerguntas = require("./perguntar")

// sem isto a conta de visita tambem ficava com uma senha que ninguem sabe
process.env.DEMO_VISITA ||= "visitante@tinany.test"

// enche a base com os dados de demonstracao; apaga o que la estiver
async function carregar() {
    let { perguntar, fechar } = abrirPerguntas()
    try {
        let base = process.env.DB_DATABASE
        console.log(`Isto apaga todos os dados da base "${base}" e põe lá os dados de demonstração.`)
        let resposta = await perguntar(`Para continuar escreve o nome da base (${base}): `)
        fechar()
        if (resposta !== base) throw new Error("nome diferente, nada foi mudado")
        await reporDemonstracao()
        console.log("Dados de demonstração carregados. Conta de visita: visitante@tinany.test / visitante2026")
    } catch (erro) {
        console.error("Erro: " + erro.message)
        process.exitCode = 1
    } finally {
        fechar()
        await conexao.end()
    }
}

carregar()
