const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { garantirMigracao } = require("./migracaoService")
const validades = require("./validadeService")
const { bloquearCaixa, gravarMovimento } = require("./caixaService")
const { mudarStock, pontosDaVenda } = require("./stockVenda")
const { resumoIva } = require("./ivaService")
const { erroPedido } = require("./erros")

const garantirTabela = () => garantirMigracao("015_devolucoes.sql")
const centimos = (valor) => Math.round(Number(valor || 0) * 100)

// o que o cliente pagou por estas unidades, ja com os descontos
function valorDevolvido(item, quantidade, venda) {
    let bruto = Number(venda.total) + Number(venda.desconto)
    // as vendas antigas nao tem o valor de cada produto depois do desconto
    let pago = item.a_pagar !== null ? centimos(item.a_pagar) : bruto > 0 ? Math.round(centimos(item.subtotal) * Number(venda.total) / bruto) : 0
    return Math.round(pago * quantidade / item.quantidade)
}

// tira o dinheiro primeiro, o resto devolve-se pelo meio com que foi pago
async function devolverPagamentos(con, vendaId, valor) {
    let [linhas] = await con.query("select * from pagamentos where venda_id = ? order by metodo = 'dinheiro' desc, id for update", [vendaId])
    let falta = valor
    let dinheiro = 0
    for (let linha of linhas) {
        let liquido = centimos(linha.valor_pago) - centimos(linha.troco)
        let tirar = Math.min(falta, liquido)
        if (tirar === 0) continue
        falta -= tirar
        if (linha.metodo === "dinheiro") dinheiro += tirar
        if (tirar === liquido) await con.query("delete from pagamentos where id = ?", [linha.id])
        else await con.query("update pagamentos set valor_pago = valor_pago - ? where id = ?", [tirar / 100, linha.id])
    }
    return dinheiro
}

async function lerVendaPaga(con, vendaId) {
    let [[venda]] = await con.query("select * from vendas where id = ? for update", [vendaId])
    if (!venda) throw erroPedido("venda não encontrada", 404)
    if (venda.status !== "paga") throw erroPedido("só se devolvem produtos de uma venda paga")
    return venda
}

function verificarPedidos(itens, devolver) {
    for (let [id, quantidade] of devolver) {
        let item = itens.find(i => i.id === id)
        if (!item) throw erroPedido("esse produto não está nesta venda")
        if (quantidade > item.quantidade) throw erroPedido(`só há ${item.quantidade} para devolver`)
    }
    if (itens.every(i => devolver.get(i.id) === i.quantidade)) throw erroPedido("para devolver tudo, cancela a venda")
}

async function reporStock(con, venda, item, quantidade, usuarioId) {
    let [[produto]] = await con.query("select estoque from produtos where id = ? for update", [item.produto_id])
    await mudarStock(con, item.produto_id, produto.estoque, quantidade, "entrada", `Devolução da venda ${venda.numero_venda}`, usuarioId)
}

// tira as unidades da linha da venda, ou a linha toda quando nao sobra nada
async function tirarDaVenda(con, item, quantidade, valor) {
    item.quantidade -= quantidade
    if (item.quantidade === 0) return con.query("delete from itens_venda where id = ?", [item.id])

    item.subtotal = Math.round(item.quantidade * centimos(item.preco_unitario)) / 100
    if (item.a_pagar !== null) item.a_pagar = (centimos(item.a_pagar) - valor) / 100
    await con.query("update itens_venda set quantidade = ?, subtotal = ?, a_pagar = ? where id = ?", [item.quantidade, item.subtotal, item.a_pagar, item.id])
}

// devolve o novo total da venda
async function acertarVenda(con, venda, itens, valor, custoDevolvido) {
    let ficam = itens.filter(i => i.quantidade > 0)
    let total = (centimos(venda.total) - valor) / 100
    // o desconto e sempre a diferenca entre os produtos e o total
    let desconto = Math.max(0, ficam.reduce((acc, i) => acc + centimos(i.subtotal), 0) - centimos(total)) / 100
    let totalIva = resumoIva(ficam).reduce((acc, i) => acc + i.iva, 0)
    let custo = venda.custo === null ? null : Number(venda.custo) - custoDevolvido
    await con.query("update vendas set total = ?, desconto = ?, custo = ?, total_iva = ? where id = ?", [total, desconto, custo, totalIva, venda.id])
    return total
}

async function tirarDoCaixa(con, venda, dinheiro, usuarioId) {
    if (dinheiro === 0) return
    let caixa = await bloquearCaixa(con, "usuario_id", usuarioId)
    if (!caixa) throw erroPedido("abre o caixa para devolver o dinheiro desta venda")
    await gravarMovimento(con, caixa, "saida", dinheiro / 100, `Devolução da venda ${venda.numero_venda}`)
}

async function tirarPontos(con, venda, total, valor) {
    if (!venda.cliente_id) return
    await con.query(
        "update clientes set pontos = greatest(0, pontos - ?), total_compras = greatest(0, total_compras - ?) where id = ?",
        [pontosDaVenda(venda.total) - pontosDaVenda(total), valor / 100, venda.cliente_id]
    )
}

// pedidos: [{ item_id, quantidade }]
async function devolverItens(vendaId, pedidos, motivo, voltaAoStock, usuarioId) {
    await Promise.all([garantirTabela(), validades.garantirTabela()])
    return transacao(async (con) => {
        let venda = await lerVendaPaga(con, vendaId)
        let [itens] = await con.query("select * from itens_venda where venda_id = ? order by produto_id, id for update", [vendaId])
        let devolver = new Map(pedidos.map(p => [p.item_id, p.quantidade]))
        verificarPedidos(itens, devolver)

        let valor = 0
        let custo = 0
        for (let item of itens) {
            let quantidade = devolver.get(item.id)
            if (!quantidade) continue
            let parte = valorDevolvido(item, quantidade, venda)
            valor += parte
            custo += Number(item.preco_custo) * quantidade

            if (voltaAoStock) await reporStock(con, venda, item, quantidade, usuarioId)
            await con.query(
                "insert into devolucoes (venda_id, produto_id, quantidade, valor, voltou_ao_stock, motivo, usuario_id) values (?, ?, ?, ?, ?, ?, ?)",
                [vendaId, item.produto_id, quantidade, parte / 100, voltaAoStock ? 1 : 0, motivo, usuarioId]
            )
            await tirarDaVenda(con, item, quantidade, parte)
        }

        let total = await acertarVenda(con, venda, itens, valor, custo)
        let dinheiro = await devolverPagamentos(con, vendaId, valor)
        await tirarDoCaixa(con, venda, dinheiro, usuarioId)
        await tirarPontos(con, venda, total, valor)
        return { venda_id: vendaId, numero_venda: venda.numero_venda, valor: valor / 100, dinheiro: dinheiro / 100, total }
    })
}

async function devolucoesDaVenda(vendaId) {
    await garantirTabela()
    let [linhas] = await conexao.query(
        `select d.id, d.produto_id, p.nome as produto_nome, d.quantidade, d.valor, d.voltou_ao_stock, d.motivo, d.criado_em, u.nome as usuario_nome
         from devolucoes d join produtos p on p.id = d.produto_id left join usuarios u on u.id = d.usuario_id
         where d.venda_id = ? order by d.id`,
        [vendaId]
    )
    return linhas
}

module.exports = { garantirTabela, devolverItens, devolucoesDaVenda }
