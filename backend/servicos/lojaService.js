const conexao = require("../database/conexao")

async function lerLoja() {
    let [[loja]] = await conexao.query(
        "select nome, endereco, telefone, nif, slogan, metodos, suporte from configuracoes_loja where id = 1"
    )
    return { ...loja, metodos: loja.metodos.split(",").filter(Boolean) }
}

async function guardarLoja(dados) {
    await conexao.query("update configuracoes_loja set ? where id = 1", [{ ...dados, metodos: dados.metodos.join(",") }])
    return lerLoja()
}

module.exports = { lerLoja, guardarLoja }
