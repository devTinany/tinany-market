const conexao = require("../database/conexao")

// dashboard geral
async function dashboardGeral() {
    let [produtos] = await conexao.promise().query("select count(*) as total from produtos")
    let [clientes] = await conexao.promise().query("select count(*) as total from clientes")
    let [vendasHoje] = await conexao.promise().query(
        "select count(*) as total, coalesce(sum(total), 0) as faturamento from vendas where date(data_venda) = curdate() and status = 'paga'"
    )
    let [vendasMes] = await conexao.promise().query(
        "select count(*) as total, coalesce(sum(total), 0) as faturamento from vendas where month(data_venda) = month(curdate()) and year(data_venda) = year(curdate()) and status = 'paga'"
    )
    let [estoqueBaixo] = await conexao.promise().query(
        "select count(*) as total from produtos where estoque <= estoque_minimo and estoque > 0"
    )
    let [semEstoque] = await conexao.promise().query(
        "select count(*) as total from produtos where estoque = 0"
    )

    return {
        total_produtos: produtos[0].total,
        total_clientes: clientes[0].total,
        vendas_hoje: {
            quantidade: vendasHoje[0].total,
            faturamento: Number(vendasHoje[0].faturamento)
        },
        vendas_mes: {
            quantidade: vendasMes[0].total,
            faturamento: Number(vendasMes[0].faturamento)
        },
        alertas: {
            estoque_baixo: estoqueBaixo[0].total,
            sem_estoque: semEstoque[0].total
        }
    }
}

async function vendasPorPeriodo(dataInicio, dataFim) {
    let [vendas] = await conexao.promise().query(`
        select 
            date(data_venda) as data,
            count(*) as total_vendas,
            sum(total) as faturamento,
            avg(total) as ticket_medio
        from vendas
        where status = 'paga' 
        and data_venda between ? and ?
        group by date(data_venda)
        order by data asc
    `, [dataInicio, dataFim])
    
    return vendas
}

async function produtosMaisVendidos(limite = 10) {
    let [produtos] = await conexao.promise().query(`
        select * from vw_produtos_mais_vendidos limit ?
    `, [limite])
    
    return produtos
}

// clientes que mais compram
async function clientesTop(limite = 10) {
    let [clientes] = await conexao.promise().query(`
        select * from vw_clientes_top limit ?
    `, [limite])
    
    return clientes
}

// métodos de pagamento mais usados
async function metodosPagamento() {
    let [metodos] = await conexao.promise().query(`
        select * from vw_metodos_pagamento
    `)
    
    return metodos
}

async function resumoMensal() {
    let [resumo] = await conexao.promise().query(`
        select * from vw_resumo_mensal limit 12
    `)
    
    return resumo
}

async function produtosEstoqueBaixoRelatorio() {
    let [produtos] = await conexao.promise().query(`
        select 
            p.id,
            p.nome,
            p.estoque,
            p.estoque_minimo,
            c.nome as categoria,
            f.nome as fornecedor
        from produtos p
        left join categorias c on p.categoria_id = c.id
        left join fornecedores f on p.fornecedor_id = f.id
        where p.estoque <= p.estoque_minimo and p.estoque > 0
        order by (p.estoque - p.estoque_minimo) asc
    `)
    
    return produtos
}

// produtos sem estoque
async function produtosSemEstoqueRelatorio() {
    let [produtos] = await conexao.promise().query(`
        select 
            p.id,
            p.nome,
            c.nome as categoria,
            f.nome as fornecedor
        from produtos p
        left join categorias c on p.categoria_id = c.id
        left join fornecedores f on p.fornecedor_id = f.id
        where p.estoque = 0
        order by p.nome
    `)
    
    return produtos
}

async function vendasPorCategoria() {
    let [categorias] = await conexao.promise().query(`
        select 
            c.nome as categoria,
            count(distinct iv.venda_id) as total_vendas,
            sum(iv.quantidade) as total_itens,
            sum(iv.subtotal) as faturamento
        from categorias c
        join produtos p on c.id = p.categoria_id
        join itens_venda iv on p.id = iv.produto_id
        join vendas v on iv.venda_id = v.id
        where v.status = 'paga'
        group by c.id, c.nome
        order by faturamento desc
    `)
    
    return categorias
}

module.exports = {
    dashboardGeral,
    vendasPorPeriodo,
    produtosMaisVendidos,
    clientesTop,
    metodosPagamento,
    resumoMensal,
    produtosEstoqueBaixoRelatorio,
    produtosSemEstoqueRelatorio,
    vendasPorCategoria
}