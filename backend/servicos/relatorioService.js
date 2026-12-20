const principal = require("../database/conexao")
const conexao = require("../database/relatorios")
const { partilhar } = require("./memoria")

const numero = (v) => Math.round(Number(v || 0) * 100) / 100
const doisDigitos = (n) => String(n).padStart(2, "0")
const textoData = (d) =>
    `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())} ` +
    `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}:${doisDigitos(d.getSeconds())}`

// so contam as vendas pagas; inicio entra, fim nao entra
function filtroVendas(inicio, fim, usuarioId) {
    let sql = "v.status = 'paga' and v.data_venda >= ? and v.data_venda < ?"
    let params = [textoData(inicio), textoData(fim)]
    if (usuarioId) {
        sql += " and v.usuario_id = ?"
        params.push(usuarioId)
    }
    return { sql, params }
}

// o iva e do estado, nao entra no lucro; sem custo nao ha lucro
const lucro = "v.total - v.total_iva - v.custo"

async function totais(inicio, fim, usuarioId) {
    let f = filtroVendas(inicio, fim, usuarioId)
    let [[t]] = await conexao.query(
        `select count(*) as vendas, sum(v.total) as receita, count(v.custo) as com_custo,
                sum(if(v.custo is null, 0, ${lucro})) as lucro
         from vendas v where ${f.sql}`,
        f.params
    )
    return {
        vendas: t.vendas,
        receita: numero(t.receita),
        ticket_medio: t.vendas ? numero(t.receita / t.vendas) : 0,
        // sem custos registados nao ha lucro para mostrar
        lucro: t.com_custo > 0 ? numero(t.lucro) : null,
        vendas_com_custo: t.com_custo
    }
}

const agrupamentos = { hora: "%H", dia: "%Y-%m-%d", mes: "%Y-%m" }

async function serie(inicio, fim, agrupar, usuarioId) {
    let f = filtroVendas(inicio, fim, usuarioId)
    let [linhas] = await conexao.query(
        `select date_format(v.data_venda, '${agrupamentos[agrupar]}') as chave, count(*) as vendas,
                sum(v.total) as receita, sum(${lucro}) as lucro
         from vendas v where ${f.sql} group by chave`,
        f.params
    )
    return new Map(linhas.map(l => [l.chave, l]))
}

async function porPagamento(inicio, fim, usuarioId) {
    let f = filtroVendas(inicio, fim, usuarioId)
    // as vendas antigas nao tem linhas em pagamentos, usa-se a forma da venda
    let [linhas] = await conexao.query(
        `select metodo, count(distinct venda_id) as vendas, sum(valor) as total from (
            select p.venda_id, p.metodo, p.valor_pago - p.troco as valor
            from pagamentos p join vendas v on v.id = p.venda_id where ${f.sql}
            union all
            select v.id, v.forma_pagamento, v.total
            from vendas v where ${f.sql} and not exists (select 1 from pagamentos p where p.venda_id = v.id)
         ) t group by metodo order by total desc`,
        [...f.params, ...f.params]
    )
    return linhas.map(l => ({ ...l, total: numero(l.total) }))
}

// valor do produto ja com a sua parte do desconto da venda
const liquido = "iv.subtotal * if(v.desconto > 0, v.total / (v.total + v.desconto), 1)"

async function porProduto(inicio, fim, usuarioId, limite) {
    let f = filtroVendas(inicio, fim, usuarioId)
    let [linhas] = await conexao.query(
        `select p.id, p.nome, c.nome as categoria, sum(iv.quantidade) as quantidade, sum(${liquido}) as total
         from itens_venda iv
         join vendas v on v.id = iv.venda_id
         join produtos p on p.id = iv.produto_id
         left join categorias c on c.id = p.categoria_id
         where ${f.sql} group by p.id, p.nome, c.nome order by quantidade desc, total desc, p.id limit ?`,
        [...f.params, limite]
    )
    return linhas.map(l => ({ ...l, quantidade: Number(l.quantidade), total: numero(l.total) }))
}

async function porCategoria(inicio, fim) {
    let f = filtroVendas(inicio, fim)
    let [linhas] = await conexao.query(
        `select coalesce(c.nome, 'Sem categoria') as nome, sum(iv.quantidade) as quantidade, sum(${liquido}) as total
         from itens_venda iv
         join vendas v on v.id = iv.venda_id
         join produtos p on p.id = iv.produto_id
         left join categorias c on c.id = p.categoria_id
         where ${f.sql} group by c.id, c.nome order by total desc`,
        f.params
    )
    return linhas.map(l => ({ ...l, quantidade: Number(l.quantidade), total: numero(l.total) }))
}

async function porFuncionario(inicio, fim, limite) {
    let f = filtroVendas(inicio, fim)
    let [linhas] = await conexao.query(
        `select u.id, u.nome, n.nome as nivel, count(*) as vendas, sum(v.total) as total
         from vendas v
         join usuarios u on u.id = v.usuario_id
         left join niveis_acesso n on n.id = u.nivel_acesso_id
         where ${f.sql} group by u.id, u.nome, n.nome order by total desc limit ?`,
        [...f.params, limite]
    )
    return linhas.map(l => ({ ...l, total: numero(l.total) }))
}

async function porCliente(inicio, fim, limite) {
    let f = filtroVendas(inicio, fim)
    let [linhas] = await conexao.query(
        `select c.id, c.nome, count(*) as vendas, sum(v.total) as total
         from vendas v join clientes c on c.id = v.cliente_id
         where ${f.sql} group by c.id, c.nome order by total desc limit ?`,
        [...f.params, limite]
    )
    return linhas.map(l => ({ ...l, total: numero(l.total) }))
}

// iva de cada taxa, arredondado venda a venda como nos recibos
async function porIva(inicio, fim) {
    let f = filtroVendas(inicio, fim)
    let [linhas] = await conexao.query(
        `select taxa, sum(valor) as valor, sum(iva) as iva from (
            select iv.iva as taxa, sum(iv.a_pagar) as valor, round(sum(iv.a_pagar) * iv.iva / (100 + iv.iva), 2) as iva
            from itens_venda iv join vendas v on v.id = iv.venda_id
            where ${f.sql} and iv.iva is not null group by iv.venda_id, iv.iva
         ) t group by taxa order by taxa desc`,
        f.params
    )
    return linhas.map(l => ({ taxa: l.taxa, base: numero(l.valor - l.iva), iva: numero(l.iva) }))
}

async function clientesNovos(inicio, fim) {
    let [[{ total }]] = await conexao.query(
        "select count(*) as total from clientes where criado_em >= ? and criado_em < ?",
        [textoData(inicio), textoData(fim)]
    )
    return total
}

// so os que precisam de atencao, e o que o sino pergunta a toda a hora
async function contarPorRepor() {
    let [[s]] = await partilhar("repor", () => principal.query(
        "select count(*) as todos, coalesce(sum(estoque = 0), 0) as esgotados from produtos where por_repor = 1"
    ))
    return { baixo: s.todos - Number(s.esgotados), esgotados: Number(s.esgotados) }
}

async function contarStock() {
    let [[{ produtos }]] = await conexao.query("select count(*) as produtos from produtos")
    return { produtos, ...(await contarPorRepor()) }
}

async function produtosPorRepor() {
    let [produtos] = await conexao.query(
        `select p.id, p.nome, p.imagem, p.estoque, p.estoque_minimo, c.nome as categoria, f.nome as fornecedor
         from produtos p
         left join categorias c on p.categoria_id = c.id
         left join fornecedores f on p.fornecedor_id = f.id
         where p.por_repor = 1 order by p.estoque, p.nome`
    )
    return produtos
}

async function relatorioStock(comCusto) {
    let [[v]] = await conexao.query(
        `select sum(estoque) as unidades, sum(estoque * preco) as venda,
                sum(estoque * preco_custo) as custo, sum(preco_custo is null) as sem_custo from produtos`
    )
    let resposta = { ...(await contarStock()), unidades: Number(v.unidades || 0), valor_venda: numero(v.venda), repor: await produtosPorRepor() }
    if (comCusto) {
        resposta.valor_custo = v.custo === null ? null : numero(v.custo)
        resposta.sem_custo = Number(v.sem_custo || 0)
    }
    return resposta
}

const inicioDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const somarDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes(), d.getSeconds())
const somarMeses = (d, n) => {
    let ultimo = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate()
    return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), ultimo), d.getHours(), d.getMinutes(), d.getSeconds())
}

const diasSemana = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]
const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]
const chaveDia = (d) => textoData(d).slice(0, 10)

// intervalo do periodo, o mesmo intervalo do periodo anterior e os pontos do grafico
function lerPeriodo(periodo, agora = new Date()) {
    let hoje = inicioDia(agora)
    let horas = Array.from({ length: 24 }, (_, h) => ({ chave: doisDigitos(h), rotulo: `${doisDigitos(h)}:00` }))

    if (periodo === "Hoje") {
        return { inicio: hoje, fim: agora, antesInicio: somarDias(hoje, -1), antesFim: somarDias(agora, -1), agrupar: "hora", pontos: horas }
    }
    if (periodo === "Ontem") {
        return { inicio: somarDias(hoje, -1), fim: hoje, antesInicio: somarDias(hoje, -2), antesFim: somarDias(hoje, -1), agrupar: "hora", pontos: horas }
    }
    if (periodo === "Semana") {
        let segunda = somarDias(hoje, 1 - (hoje.getDay() || 7))
        let pontos = diasSemana.map((rotulo, i) => ({ chave: chaveDia(somarDias(segunda, i)), rotulo }))
        return { inicio: segunda, fim: agora, antesInicio: somarDias(segunda, -7), antesFim: somarDias(agora, -7), agrupar: "dia", pontos }
    }
    if (periodo === "Mês") {
        let inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1)
        let dias = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate()
        let pontos = Array.from({ length: dias }, (_, i) => ({ chave: chaveDia(somarDias(inicio, i)), rotulo: String(i + 1) }))
        return { inicio, fim: agora, antesInicio: somarMeses(inicio, -1), antesFim: somarMeses(agora, -1), agrupar: "dia", pontos }
    }
    if (periodo === "Ano") {
        let inicio = new Date(hoje.getFullYear(), 0, 1)
        let pontos = meses.map((rotulo, i) => ({ chave: `${hoje.getFullYear()}-${doisDigitos(i + 1)}`, rotulo }))
        return { inicio, fim: agora, antesInicio: somarMeses(inicio, -12), antesFim: somarMeses(agora, -12), agrupar: "mes", pontos }
    }
    return null
}

// receita null: ainda nao chegou; lucro null: falta o custo dos produtos
function preencher(pontos, mapa, comLucro, ultimo = null) {
    return pontos.map(({ chave, rotulo }) => {
        let l = mapa.get(chave)
        let futuro = ultimo !== null && chave > ultimo
        let ponto = { rotulo, vendas: l?.vendas || 0, receita: futuro ? null : numero(l?.receita) }
        if (comLucro) ponto.lucro = futuro || (l && l.lucro === null) ? null : numero(l?.lucro)
        return ponto
    })
}

function ultimoPonto(periodo, { fim, agrupar }) {
    if (periodo === "Ontem") return null
    if (agrupar === "hora") return doisDigitos(fim.getHours())
    return textoData(fim).slice(0, agrupar === "dia" ? 10 : 7)
}

// null quando nao ha valor anterior para comparar
const variacao = (atual, antes) => (antes > 0 ? Math.round(((atual - antes) / antes) * 1000) / 10 : null)

const semLucro = ({ lucro, vendas_com_custo, ...resto }) => resto

// com usuarioId mostra so as vendas dessa pessoa
function dashboard(periodo, { usuarioId = null, verLucro = false } = {}) {
    return partilhar(`dashboard|${periodo}|${usuarioId}|${verLucro}`, () => calcularDashboard(periodo, usuarioId, verLucro))
}

async function calcularDashboard(periodo, usuarioId, verLucro) {
    let p = lerPeriodo(periodo)
    if (!p) return null

    let [atual, antes, mapa, pagamentos, produtos, funcionarios, novos, novosAntes, stock] = await Promise.all([
        totais(p.inicio, p.fim, usuarioId),
        totais(p.antesInicio, p.antesFim, usuarioId),
        serie(p.inicio, p.fim, p.agrupar, usuarioId),
        porPagamento(p.inicio, p.fim, usuarioId),
        porProduto(p.inicio, p.fim, usuarioId, 5),
        usuarioId ? null : porFuncionario(p.inicio, p.fim, 5),
        clientesNovos(p.inicio, p.fim),
        clientesNovos(p.antesInicio, p.antesFim),
        contarStock()
    ])

    return {
        so_minhas: Boolean(usuarioId),
        totais: verLucro ? atual : semLucro(atual),
        clientes_novos: novos,
        variacao: {
            receita: variacao(atual.receita, antes.receita),
            vendas: variacao(atual.vendas, antes.vendas),
            clientes: variacao(novos, novosAntes)
        },
        grafico: preencher(p.pontos, mapa, verLucro && atual.lucro !== null, ultimoPonto(periodo, p)),
        pagamentos,
        produtos,
        funcionarios,
        stock
    }
}

// inicio e fim sao datas, as duas incluidas; acima de 62 dias junta por mes
function relatorioVendas(inicio, fim, verLucro) {
    return partilhar(`vendas|${textoData(inicio)}|${textoData(fim)}|${verLucro}`, () => calcularVendas(inicio, fim, verLucro))
}

async function calcularVendas(inicio, fim, verLucro) {
    let fimFora = somarDias(fim, 1)
    let dias = Math.round((fimFora - inicio) / 86400000)
    let agrupar = dias > 62 ? "mes" : "dia"
    let pontos = []

    if (agrupar === "dia") {
        for (let d = inicio; d < fimFora; d = somarDias(d, 1)) {
            pontos.push({ chave: chaveDia(d), rotulo: `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}` })
        }
    } else {
        for (let d = new Date(inicio.getFullYear(), inicio.getMonth(), 1); d < fimFora; d = somarMeses(d, 1)) {
            pontos.push({ chave: chaveDia(d).slice(0, 7), rotulo: `${meses[d.getMonth()]} ${d.getFullYear()}` })
        }
    }

    let [geral, mapa, pagamentos, categorias, produtos, funcionarios, clientes, iva] = await Promise.all([
        totais(inicio, fimFora),
        serie(inicio, fimFora, agrupar),
        porPagamento(inicio, fimFora),
        porCategoria(inicio, fimFora),
        porProduto(inicio, fimFora, null, 50),
        porFuncionario(inicio, fimFora, 50),
        porCliente(inicio, fimFora, 50),
        porIva(inicio, fimFora)
    ])

    return {
        agrupar,
        totais: verLucro ? geral : semLucro(geral),
        grafico: preencher(pontos, mapa, verLucro && geral.lucro !== null),
        pagamentos, categorias, produtos, funcionarios, clientes, iva
    }
}

module.exports = { dashboard, lerPeriodo, relatorioVendas, relatorioStock, contarStock, contarPorRepor, produtosPorRepor }
