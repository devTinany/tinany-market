const conexao = require("../database/conexao")

async function listarPromocoes() {
    let [promocoes] = await conexao.promise().query(`
        select p.*, prod.nome as produto_nome, c.nome as categoria_nome
        from promocoes p
        left join produtos prod on p.produto_id = prod.id
        left join categorias c on p.categoria_id = c.id
        order by p.criado_em desc
    `)
    return promocoes
}

async function listarPromocoesAtivas() {
    let [promocoes] = await conexao.promise().query(`
        select p.*, prod.nome as produto_nome, c.nome as categoria_nome
        from promocoes p
        left join produtos prod on p.produto_id = prod.id
        left join categorias c on p.categoria_id = c.id
        where p.ativa = 1
        and p.data_inicio <= now()
        and p.data_fim >= now()
        order by p.criado_em desc
    `)
    return promocoes
}

async function criarPromocao(dados) {
    let [resultado] = await conexao.promise().query(
        `insert into promocoes 
        (nome, descricao, tipo, valor_desconto, produto_id, categoria_id, quantidade_minima, valor_minimo_compra, data_inicio, data_fim)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            dados.nome,
            dados.descricao || null,
            dados.tipo,
            dados.valor_desconto,
            dados.produto_id || null,
            dados.categoria_id || null,
            dados.quantidade_minima || 1,
            dados.valor_minimo_compra || 0,
            dados.data_inicio,
            dados.data_fim
        ]
    )
    return { id: resultado.insertId, ...dados }
}

async function atualizarPromocao(id, dados) {
    let [resultado] = await conexao.promise().query(
        `update promocoes set 
        nome = ?, descricao = ?, tipo = ?, valor_desconto = ?, produto_id = ?, 
        categoria_id = ?, quantidade_minima = ?, valor_minimo_compra = ?, 
        data_inicio = ?, data_fim = ?, ativa = ?
        where id = ?`,
        [
            dados.nome,
            dados.descricao,
            dados.tipo,
            dados.valor_desconto,
            dados.produto_id || null,
            dados.categoria_id || null,
            dados.quantidade_minima,
            dados.valor_minimo_compra,
            dados.data_inicio,
            dados.data_fim,
            dados.ativa,
            id
        ]
    )
    return resultado.affectedRows > 0
}

async function eliminarPromocao(id) {
    let [resultado] = await conexao.promise().query("delete from promocoes where id = ?", [id])
    return resultado.affectedRows > 0
}

// ativar/desativar promoção
async function togglePromocao(id, ativa) {
    let [resultado] = await conexao.promise().query(
        "update promocoes set ativa = ? where id = ?",
        [ativa ? 1 : 0, id]
    )
    return resultado.affectedRows > 0
}

async function calcularDescontoItem(produtoId, quantidade, precoUnitario) {
    let [promocoes] = await conexao.promise().query(`
        select * from promocoes
        where ativa = 1
        and data_inicio <= now()
        and data_fim >= now()
        and (produto_id = ? or categoria_id = (select categoria_id from produtos where id = ?))
    `, [produtoId, produtoId])

    let desconto = 0
    let promocaoAplicada = null

    for (let promo of promocoes) {
        let descontoTemp = 0

        if (promo.tipo === 'percentual') {
            descontoTemp = (precoUnitario * quantidade) * (promo.valor_desconto / 100)
        } else if (promo.tipo === 'fixo') {
            descontoTemp = promo.valor_desconto * quantidade
        } else if (promo.tipo === 'quantidade') {
            if (quantidade >= promo.quantidade_minima) {
                // exemplo: compre 2, leve 3 (paga 2, leva 3)
                let itensGratis = Math.floor(quantidade / (promo.quantidade_minima + 1))
                descontoTemp = itensGratis * precoUnitario
            }
        }

        if (descontoTemp > desconto) {
            desconto = descontoTemp
            promocaoAplicada = promo
        }
    }

    return { desconto, promocaoAplicada }
}

async function calcularDescontoCarrinho(itensCarrinho, subtotal) {
    let descontoTotal = 0
    let promocoesAplicadas = []

    // desconto por item
    for (let item of itensCarrinho) {
        let resultado = await calcularDescontoItem(item.produto_id, item.quantidade, item.preco_unitario)
        descontoTotal += resultado.desconto
        if (resultado.promocaoAplicada) {
            promocoesAplicadas.push({
                produto: item.nome,
                promocao: resultado.promocaoAplicada.nome,
                desconto: resultado.desconto
            })
        }
    }

    // verificar promoções por valor mínimo
    let [promocoesValor] = await conexao.promise().query(`
        select * from promocoes
        where ativa = 1
        and tipo = 'valor_minimo'
        and data_inicio <= now()
        and data_fim >= now()
        and valor_minimo_compra <= ?
    `, [subtotal])

    for (let promo of promocoesValor) {
        let descontoTemp = 0
        if (promo.tipo === 'percentual') {
            descontoTemp = subtotal * (promo.valor_desconto / 100)
        } else if (promo.tipo === 'fixo') {
            descontoTemp = promo.valor_desconto
        }

        if (descontoTemp > 0) {
            descontoTotal += descontoTemp
            promocoesAplicadas.push({
                produto: 'carrinho inteiro',
                promocao: promo.nome,
                desconto: descontoTemp
            })
        }
    }

    return { descontoTotal, promocoesAplicadas }
}

module.exports = {
    listarPromocoes,
    listarPromocoesAtivas,
    criarPromocao,
    atualizarPromocao,
    eliminarPromocao,
    togglePromocao,
    calcularDescontoItem,
    calcularDescontoCarrinho
}