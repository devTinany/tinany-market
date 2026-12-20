const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { erroPedido } = require("./erros")

const arredondar = (valor) => Math.round(valor * 100) / 100

async function abrirCaixa(usuarioId, valorInicial, observacoes) {
    return transacao(async (con) => {
        // bloqueia o utilizador para nao abrir dois caixas ao mesmo tempo
        await con.query("select id from usuarios where id = ? for update", [usuarioId])
        if (await verificarCaixaAberto(usuarioId, con)) throw erroPedido("já tens um caixa aberto")

        let [resultado] = await con.query(
            "insert into caixas (usuario_id, valor_inicial, observacoes, status) values (?, ?, ?, 'aberto')",
            [usuarioId, valorInicial, observacoes || null]
        )
        return { id: resultado.insertId, usuario_id: usuarioId, valor_inicial: valorInicial, status: "aberto" }
    })
}

async function fecharCaixa(caixaId, valorFinal, observacoes) {
    let [resultado] = await conexao.query(
        `update caixas set valor_final = ?, data_fechamento = now(), status = 'fechado',
         observacoes = coalesce(?, observacoes) where id = ? and status = 'aberto'`,
        [valorFinal, observacoes || null, caixaId]
    )
    return resultado.affectedRows > 0
}

// procura o caixa aberto e bloqueia-o ate ao fim da transacao
async function bloquearCaixa(con, campo, id) {
    let [caixas] = await con.query(
        `select * from caixas where ${campo === "usuario_id" ? "usuario_id" : "id"} = ? and status = 'aberto'
         order by data_abertura desc limit 1 for update`,
        [id]
    )
    return caixas[0] || null
}

async function saldoCaixa(con, caixa) {
    let [[{ saldo }]] = await con.query(
        "select coalesce(sum(if(tipo = 'entrada', valor, -valor)), 0) as saldo from movimentos_caixa where caixa_id = ?",
        [caixa.id]
    )
    return arredondar(Number(caixa.valor_inicial) + Number(saldo))
}

// o caixa tem de vir do bloquearCaixa
async function gravarMovimento(con, caixa, tipo, valor, descricao) {
    if (tipo === "saida") {
        let saldo = await saldoCaixa(con, caixa)
        if (valor > saldo) throw erroPedido(`o caixa só tem ${saldo.toFixed(2)} Kz`)
    }
    let [resultado] = await con.query(
        "insert into movimentos_caixa (caixa_id, tipo, valor, descricao) values (?, ?, ?, ?)",
        [caixa.id, tipo, valor, descricao || null]
    )
    return { id: resultado.insertId, caixa_id: caixa.id, tipo, valor, descricao }
}

async function adicionarMovimento(caixaId, tipo, valor, descricao) {
    return transacao(async (con) => {
        let caixa = await bloquearCaixa(con, "id", caixaId)
        if (!caixa) throw erroPedido("o caixa está fechado")
        return gravarMovimento(con, caixa, tipo, valor, descricao)
    })
}

async function listarCaixas({ somenteAbertos = false, usuarioId = null } = {}) {
    let [caixas] = await conexao.query(
        `select c.*, u.nome as usuario_nome from caixas c
         left join usuarios u on c.usuario_id = u.id
         where (? = 0 or c.status = 'aberto') and (? is null or c.usuario_id = ?)
         order by c.data_abertura desc, c.id desc limit 100`,
        [somenteAbertos ? 1 : 0, usuarioId, usuarioId]
    )
    return caixas
}

async function verDetalhesCaixa(caixaId) {
    let [caixas] = await conexao.query(
        "select c.*, u.nome as usuario_nome from caixas c left join usuarios u on c.usuario_id = u.id where c.id = ?",
        [caixaId]
    )
    if (caixas.length === 0) return null
    let caixa = caixas[0]

    let [movimentos] = await conexao.query(
        "select * from movimentos_caixa where caixa_id = ? order by criado_em desc, id desc",
        [caixaId]
    )
    let somar = (tipo) => arredondar(movimentos.filter(m => m.tipo === tipo).reduce((acc, m) => acc + Number(m.valor), 0))

    let entradas = somar("entrada")
    let saidas = somar("saida")
    let saldo = arredondar(Number(caixa.valor_inicial) + entradas - saidas)
    let final = caixa.valor_final === null ? null : Number(caixa.valor_final)

    return {
        ...caixa,
        movimentos,
        resumo: {
            valor_inicial: Number(caixa.valor_inicial),
            total_entradas: entradas,
            total_saidas: saidas,
            saldo_esperado: saldo,
            valor_final: final,
            diferenca: final === null ? null : arredondar(final - saldo)
        }
    }
}

async function verificarCaixaAberto(usuarioId, con = conexao) {
    let [caixas] = await con.query(
        "select * from caixas where usuario_id = ? and status = 'aberto' order by data_abertura desc limit 1",
        [usuarioId]
    )
    return caixas[0] || null
}

module.exports = {
    abrirCaixa,
    fecharCaixa,
    bloquearCaixa,
    gravarMovimento,
    adicionarMovimento,
    listarCaixas,
    verDetalhesCaixa,
    verificarCaixaAberto
}
