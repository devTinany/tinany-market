const path = require("path")
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true })
const conexao = require("../database/conexao")
const { pasta, listarCopias, fazerCopia, restaurarCopia } = require("../servicos/copiaService")
const abrirPerguntas = require("./perguntar")

async function restaurar() {
    let { perguntar, fechar } = abrirPerguntas()
    try {
        let copias = await listarCopias()
        if (copias.length === 0) throw new Error("nao ha copias em " + pasta)
        copias.forEach((c, i) => console.log(`${String(i + 1).padStart(3)}. ${c.feita_em.toLocaleString("pt-PT")}  (${Math.ceil(c.tamanho / 1024)} KB)`))

        let escolha = copias[Number(await perguntar("\nNumero da copia: ")) - 1]
        if (!escolha) throw new Error("esse numero nao esta na lista")

        console.log(`\nA base "${process.env.DB_DATABASE}" volta ao que era em ${escolha.feita_em.toLocaleString("pt-PT")}.`)
        console.log("O que foi feito depois disso perde-se. Para o backend antes de continuar.")
        if ((await perguntar('Escreve "restaurar" para confirmar: ')) !== "restaurar") throw new Error("cancelado")

        console.log("A guardar primeiro como esta agora...")
        let antes = await fazerCopia(false)
        console.log("Guardado em " + antes)
        await restaurarCopia(escolha.nome)
        // toda a gente tem de entrar outra vez
        await conexao.query("delete from sessoes")
        console.log("Feito. Liga o backend outra vez.")
    } catch (erro) {
        console.error("Erro: " + erro.message)
        process.exitCode = 1
    } finally {
        fechar()
        await conexao.end()
    }
}

restaurar()
