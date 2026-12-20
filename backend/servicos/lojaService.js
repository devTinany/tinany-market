const conexao = require("../database/conexao")

async function lerLoja(con = conexao) {
    let [[loja]] = await con.query(
        "select nome, endereco, telefone, nif, slogan, metodos, suporte, iva_ligado, iva, papel, imprimir_sozinho from configuracoes_loja where id = 1"
    )
    return {
        ...loja,
        metodos: loja.metodos.split(",").filter(Boolean),
        iva_ligado: Boolean(loja.iva_ligado),
        imprimir_sozinho: Boolean(loja.imprimir_sozinho)
    }
}

async function guardarLoja(dados) {
    await conexao.query("update configuracoes_loja set ? where id = 1", [{ ...dados, metodos: dados.metodos.join(",") }])
    return lerLoja()
}

module.exports = { lerLoja, guardarLoja }
