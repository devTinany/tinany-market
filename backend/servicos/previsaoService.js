const conexao = require("../database/conexao")

// previsao de stock: a partir das vendas recentes, quando acaba cada produto e quanto comprar
// janela de 28 dias, com mais peso na ultima semana para apanhar mudancas depressa
const JANELA = 28
const SEMANA = 7
const PESO_SEMANA = 0.6

const arredondar = (n, casas = 2) => Math.round(n * 10 ** casas) / 10 ** casas

// a matematica, sem base de dados, para se poder testar sozinha
// linha: estoque, estoque_minimo, q_semana, q_janela, idade (dias desde a primeira venda), dias_com_vendas
function calcular(linha, cobertura, hoje = new Date()) {
    let idade = Math.max(1, linha.idade)
    let mediaJanela = linha.q_janela / Math.min(JANELA, idade)
    let mediaSemana = linha.q_semana / Math.min(SEMANA, idade)
    // produto novo, com menos de uma semana de vendas: so ha uma media
    let media = idade >= SEMANA ? PESO_SEMANA * mediaSemana + (1 - PESO_SEMANA) * mediaJanela : mediaJanela

    if (media <= 0) {
        return { media_diaria: 0, dias_restantes: null, acaba_em: null, sugestao: 0, tendencia: "sem vendas", confianca: "baixa", comprar: false }
    }

    let estoque = Math.max(0, linha.estoque)
    let dias = estoque / media
    let acaba = new Date(hoje)
    acaba.setDate(acaba.getDate() + Math.floor(dias))

    // o que falta para aguentar os dias de cobertura e ainda ficar com o minimo
    let sugestao = Math.max(0, Math.ceil(media * cobertura + linha.estoque_minimo - estoque))

    let razao = mediaJanela > 0 ? mediaSemana / mediaJanela : 1
    let tendencia = idade < SEMANA ? "estável" : razao >= 1.25 ? "a subir" : razao <= 0.75 ? "a descer" : "estável"
    let confianca = linha.dias_com_vendas >= 10 ? "alta" : linha.dias_com_vendas >= 4 ? "média" : "baixa"

    return {
        media_diaria: arredondar(media),
        dias_restantes: arredondar(dias, 1),
        acaba_em: acaba.toISOString().slice(0, 10),
        sugestao,
        tendencia,
        confianca,
        comprar: dias <= cobertura
    }
}

// cobertura: para quantos dias se quer ter stock depois de comprar
async function preverStock({ cobertura = 14, verCusto = false, so = "" } = {}) {
    let [linhas] = await conexao.query(
        `select p.id, p.nome, p.estoque, p.estoque_minimo, p.preco_custo, c.nome as categoria,
                coalesce(r.q_semana, 0) as q_semana, coalesce(r.q_janela, 0) as q_janela,
                coalesce(r.dias_com_vendas, 0) as dias_com_vendas,
                coalesce(datediff(curdate(), date(pv.primeira)) + 1, 0) as idade
         from produtos p
         left join categorias c on c.id = p.categoria_id
         left join (
             select iv.produto_id,
                    sum(case when v.data_venda >= curdate() - interval ${SEMANA - 1} day then iv.quantidade else 0 end) as q_semana,
                    sum(iv.quantidade) as q_janela,
                    count(distinct date(v.data_venda)) as dias_com_vendas
             from itens_venda iv join vendas v on v.id = iv.venda_id
             where v.status <> 'cancelada' and v.data_venda >= curdate() - interval ${JANELA - 1} day
             group by iv.produto_id
         ) r on r.produto_id = p.id
         left join (
             select iv.produto_id, min(v.data_venda) as primeira
             from itens_venda iv join vendas v on v.id = iv.venda_id
             where v.status <> 'cancelada'
             group by iv.produto_id
         ) pv on pv.produto_id = p.id`
    )

    let produtos = linhas.map((l) => {
        let previsao = calcular({ ...l, q_semana: Number(l.q_semana), q_janela: Number(l.q_janela) }, cobertura)
        let custo = verCusto && l.preco_custo !== null ? arredondar(previsao.sugestao * Number(l.preco_custo)) : undefined
        return {
            id: l.id, nome: l.nome, categoria: l.categoria, estoque: l.estoque, estoque_minimo: l.estoque_minimo,
            ...previsao,
            ...(custo !== undefined && { custo_sugestao: custo })
        }
    })

    if (so === "comprar") produtos = produtos.filter((p) => p.comprar)
    // primeiro o que acaba mais cedo; os sem vendas no fim
    produtos.sort((a, b) => (a.dias_restantes ?? Infinity) - (b.dias_restantes ?? Infinity) || a.nome.localeCompare(b.nome))

    return { janela_dias: JANELA, cobertura_dias: cobertura, gerado_em: new Date().toISOString(), produtos }
}

module.exports = { calcular, preverStock, JANELA }
