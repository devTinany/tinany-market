const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { garantirMigracao } = require("./migracaoService")
const { partilhar } = require("./memoria")
const { erroPedido } = require("./erros")

// com quantos dias de antecedencia se avisa
const DIAS_AVISO = 7

const garantirTabela = () => garantirMigracao("014_validades.sql")
const colunas = "id, produto_id, quantidade, date_format(validade, '%Y-%m-%d') as validade, datediff(validade, curdate()) as dias"

// vende-se primeiro o que acaba mais cedo, por isso o stock que resta e o dos lotes mais novos
// os lotes tem de vir do que acaba mais tarde para o que acaba mais cedo
function repartir(lotes, estoque) {
    let falta = Math.max(0, estoque)
    return lotes.map(lote => {
        let restam = Math.min(lote.quantidade, falta)
        falta -= restam
        return { ...lote, restam }
    })
}

async function lerLotes(con, produtoId, estoque) {
    let [lotes] = await con.query(`select ${colunas} from validades where produto_id = ? order by validades.validade desc for update`, [produtoId])
    return repartir(lotes, estoque)
}

// chamar antes de o stock subir, senao um lote ja vendido voltava a aparecer
async function acertarLotes(con, produtoId, estoque) {
    let lotes = await lerLotes(con, produtoId, estoque)
    for (let lote of lotes) {
        if (lote.restam === 0) await con.query("delete from validades where id = ?", [lote.id])
        else if (lote.restam !== lote.quantidade) await con.query("update validades set quantidade = ? where id = ?", [lote.restam, lote.id])
    }
    return lotes.reduce((acc, l) => acc + l.restam, 0)
}

async function juntarLote(con, produtoId, quantidade, validade) {
    await con.query(
        `insert into validades (produto_id, validade, quantidade) values (?, ?, ?)
         on duplicate key update quantidade = quantidade + ?`,
        [produtoId, validade, quantidade, quantidade]
    )
}

async function bloquearProduto(con, produtoId) {
    let [[produto]] = await con.query("select estoque from produtos where id = ? for update", [produtoId])
    if (!produto) throw erroPedido("produto não encontrado", 404)
    return produto
}

// por a data em unidades que ja estao na loja
async function marcarValidade(produtoId, quantidade, validade) {
    await garantirTabela()
    return transacao(async (con) => {
        let { estoque } = await bloquearProduto(con, produtoId)
        let semData = estoque - await acertarLotes(con, produtoId, estoque)
        if (quantidade > semData) throw erroPedido(`só há ${Math.max(0, semData)} unidades sem validade marcada`)
        await juntarLote(con, produtoId, quantidade, validade)
    })
}

// do que acaba primeiro para o ultimo
async function validadesDoProduto(produtoId) {
    await garantirTabela()
    let [[produto]] = await conexao.query("select estoque from produtos where id = ?", [produtoId])
    if (!produto) throw erroPedido("produto não encontrado", 404)
    let [lotes] = await conexao.query(`select ${colunas} from validades where produto_id = ? order by validades.validade desc`, [produtoId])
    return repartir(lotes, produto.estoque).filter(l => l.restam > 0).reverse()
}

async function listarAVencer(dias = DIAS_AVISO) {
    await garantirTabela()
    let [linhas] = await conexao.query(
        `select v.id, v.produto_id, v.quantidade, date_format(v.validade, '%Y-%m-%d') as validade, datediff(v.validade, curdate()) as dias,
                p.nome, p.imagem, p.estoque, p.estoque_minimo
         from validades v join produtos p on p.id = v.produto_id
         where v.produto_id in (select produto_id from validades where validade <= curdate() + interval ? day)
         order by v.produto_id, v.validade desc`,
        [dias]
    )
    let porProduto = Map.groupBy(linhas, l => l.produto_id)
    return [...porProduto.values()]
        .flatMap(lotes => repartir(lotes, lotes[0].estoque))
        .filter(l => l.restam > 0 && l.dias <= dias)
        .sort((a, b) => a.dias - b.dias || a.nome.localeCompare(b.nome))
}

// o sino pergunta isto a toda a hora
const contarAVencer = () => partilhar("a-vencer", async () => (await listarAVencer()).length)

// tira da loja o que resta do lote
async function retirarLote(produtoId, loteId, usuarioId) {
    await garantirTabela()
    return transacao(async (con) => {
        let { estoque } = await bloquearProduto(con, produtoId)
        let lote = (await lerLotes(con, produtoId, estoque)).find(l => l.id === loteId)
        if (!lote || lote.restam === 0) throw erroPedido("essa validade já não existe", 404)

        await con.query("update produtos set estoque = ? where id = ?", [estoque - lote.restam, produtoId])
        await con.query(
            `insert into movimentacoes_estoque (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id)
             values (?, 'saida', ?, ?, ?, 'Fora de validade', ?)`,
            [produtoId, lote.restam, estoque, estoque - lote.restam, usuarioId]
        )
        await con.query("delete from validades where id = ?", [loteId])
        return { retiradas: lote.restam, estoque: estoque - lote.restam }
    })
}

// o lote ja se vendeu ou a data estava errada; o stock fica como esta
async function apagarLote(produtoId, loteId) {
    await garantirTabela()
    let [resultado] = await conexao.query("delete from validades where id = ? and produto_id = ?", [loteId, produtoId])
    return resultado.affectedRows > 0
}

module.exports = {
    DIAS_AVISO, garantirTabela, repartir, acertarLotes, juntarLote, marcarValidade,
    validadesDoProduto, listarAVencer, contarAVencer, retirarLote, apagarLote
}
