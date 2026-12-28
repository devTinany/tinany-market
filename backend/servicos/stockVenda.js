const { acertarLotes } = require("./validadeService")

// 1 ponto a cada 1000 Kz
const pontosDaVenda = (total) => Math.floor(Number(total) / 1000)

// o produto ja tem de estar bloqueado na transacao
async function mudarStock(con, produtoId, anterior, diferenca, tipo, motivo, usuarioId) {
    if (diferenca > 0) await acertarLotes(con, produtoId, anterior)
    await con.query("update produtos set estoque = ? where id = ?", [anterior + diferenca, produtoId])
    await con.query(
        `insert into movimentacoes_estoque
         (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id) values (?, ?, ?, ?, ?, ?, ?)`,
        [produtoId, tipo, Math.abs(diferenca), anterior, anterior + diferenca, motivo, usuarioId]
    )
}

module.exports = { pontosDaVenda, mudarStock }
