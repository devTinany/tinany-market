const fs = require("fs/promises")
const path = require("path")
const crypto = require("crypto")
const conexao = require("../database/conexao")

const pasta = path.join(__dirname, "..", "uploads")

// ve o tipo pelo conteudo e nao pelo nome do ficheiro
function extensao(dados) {
    if (dados.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg"
    if (dados.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png"
    if (dados.subarray(0, 4).toString() === "RIFF" && dados.subarray(8, 12).toString() === "WEBP") return "webp"
    return null
}

async function apagarFicheiro(nome) {
    if (nome) await fs.rm(path.join(pasta, path.basename(nome)), { force: true })
}

// tabela e sempre "produtos", "categorias" ou "usuarios"
async function guardarImagem(tabela, id, dados) {
    let [linhas] = await conexao.query("select imagem from ?? where id = ?", [tabela, id])
    if (linhas.length === 0) return null

    let nome = `${crypto.randomUUID()}.${extensao(dados)}`
    await fs.mkdir(pasta, { recursive: true })
    await fs.writeFile(path.join(pasta, nome), dados)
    await conexao.query("update ?? set imagem = ? where id = ?", [tabela, nome, id])
    await apagarFicheiro(linhas[0].imagem)
    return nome
}

async function removerImagem(tabela, id) {
    let [linhas] = await conexao.query("select imagem from ?? where id = ?", [tabela, id])
    if (linhas.length === 0) return false

    await conexao.query("update ?? set imagem = null where id = ?", [tabela, id])
    await apagarFicheiro(linhas[0].imagem)
    return true
}

module.exports = { pasta, extensao, apagarFicheiro, guardarImagem, removerImagem }
