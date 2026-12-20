const conexao = require("../database/conexao")
const { erroPedido } = require("./erros")

const arredondar = (valor) => Math.round(valor * 100) / 100

const aDecorrer = "p.ativa = 1 and p.data_inicio <= now() and p.data_fim >= now()"

async function buscarPromocoes(condicao = "1 = 1", params = []) {
    let [promocoes] = await conexao.query(
        `select p.id, p.nome, p.descricao, p.tipo, p.valor_desconto, p.produto_id, p.categoria_id,
                p.quantidade_minima, p.valor_minimo_compra, p.ativa,
                date_format(p.data_inicio, '%Y-%m-%d') as data_inicio,
                date_format(p.data_fim, '%Y-%m-%d') as data_fim,
                case when p.data_fim < now() then 'terminada'
                     when p.ativa = 0 then 'desligada'
                     when p.data_inicio > now() then 'agendada'
                     else 'ativa' end as estado,
                prod.nome as produto_nome, c.nome as categoria_nome
         from promocoes p
         left join produtos prod on p.produto_id = prod.id
         left join categorias c on p.categoria_id = c.id
         where ${condicao} order by p.criado_em desc, p.id desc`,
        params
    )
    return promocoes
}

const listarPromocoes = () => buscarPromocoes()
const listarPromocoesAtivas = () => buscarPromocoes(aDecorrer)

async function confirmarAlvo({ produto_id, categoria_id }) {
    if (produto_id) {
        let [produtos] = await conexao.query("select id from produtos where id = ?", [produto_id])
        if (produtos.length === 0) throw erroPedido("produto não encontrado")
    }
    if (categoria_id) {
        let [categorias] = await conexao.query("select id from categorias where id = ?", [categoria_id])
        if (categorias.length === 0) throw erroPedido("categoria não encontrada")
    }
}

const valores = (d) => [
    d.nome, d.descricao, d.tipo, d.valor_desconto, d.produto_id, d.categoria_id, d.quantidade_minima,
    d.valor_minimo_compra, `${d.data_inicio} 00:00:00`, `${d.data_fim} 23:59:59`
]

async function criarPromocao(dados) {
    await confirmarAlvo(dados)
    let [resultado] = await conexao.query(
        `insert into promocoes
         (nome, descricao, tipo, valor_desconto, produto_id, categoria_id, quantidade_minima, valor_minimo_compra, data_inicio, data_fim)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        valores(dados)
    )
    return (await buscarPromocoes("p.id = ?", [resultado.insertId]))[0]
}

async function atualizarPromocao(id, dados) {
    await confirmarAlvo(dados)
    let [resultado] = await conexao.query(
        `update promocoes set nome = ?, descricao = ?, tipo = ?, valor_desconto = ?, produto_id = ?, categoria_id = ?,
                quantidade_minima = ?, valor_minimo_compra = ?, data_inicio = ?, data_fim = ?
         where id = ?`,
        [...valores(dados), id]
    )
    return resultado.affectedRows > 0
}

async function eliminarPromocao(id) {
    let [resultado] = await conexao.query("delete from promocoes where id = ?", [id])
    return resultado.affectedRows > 0
}

async function togglePromocao(id, ativa) {
    let [resultado] = await conexao.query("update promocoes set ativa = ? where id = ?", [ativa ? 1 : 0, id])
    return resultado.affectedRows > 0
}

function descontoItem(promo, item) {
    let total = item.quantidade * item.preco_unitario
    if (promo.tipo === "percentual") return total * promo.valor_desconto / 100
    if (promo.tipo === "fixo") return Math.min(total, promo.valor_desconto * item.quantidade)
    // paga 2, leva 3: um gratis em cada grupo de 3
    if (promo.tipo === "quantidade") return Math.floor(item.quantidade / (promo.quantidade_minima + 1)) * item.preco_unitario
    return 0
}

// cada produto fica so com a melhor promocao, e a compra toda tambem
function aplicarPromocoes(promocoes, itens) {
    let melhor = (lista, calcular) => lista.reduce((atual, promo) => {
        let desconto = arredondar(calcular(promo))
        return desconto > atual.desconto ? { desconto, promocao: promo.nome } : atual
    }, { desconto: 0, promocao: null })

    for (let item of itens) {
        let servem = promocoes.filter(p =>
            p.tipo !== "valor_minimo" &&
            (p.produto_id === item.produto_id || (p.categoria_id !== null && p.categoria_id === item.categoria_id))
        )
        Object.assign(item, melhor(servem, promo => descontoItem(promo, item)))
    }

    let aPagar = arredondar(itens.reduce((acc, item) => acc + item.subtotal - item.desconto, 0))
    let compra = melhor(
        promocoes.filter(p => p.tipo === "valor_minimo" && aPagar >= Number(p.valor_minimo_compra)),
        promo => Math.min(aPagar, promo.valor_desconto)
    )
    let nosItens = itens.reduce((acc, item) => acc + item.desconto, 0)
    return { desconto: arredondar(nosItens + compra.desconto), compra }
}

module.exports = {
    listarPromocoes,
    listarPromocoesAtivas,
    criarPromocao,
    atualizarPromocao,
    eliminarPromocao,
    togglePromocao,
    aplicarPromocoes
}
