const conexao = require("./conexao")

// corre tudo na mesma ligacao; se falhar, desfaz
async function transacao(funcao) {
    let con = await conexao.getConnection()
    try {
        await con.beginTransaction()
        let resultado = await funcao(con)
        await con.commit()
        return resultado
    } catch (erro) {
        await con.rollback()
        throw erro
    } finally {
        con.release()
    }
}

module.exports = transacao
