const transacao = require("../database/transacao")
const auditoria = require("./auditoriaService")
const { registarMovimento } = require("./produtoService")

const LINHAS = 200
const igual = (a, b) => (a === null || b === null ? a === b : typeof b === "number" ? Number(a) === b : a === b)

// acha a categoria ou o fornecedor pelo nome, ou cria
async function idPorNome(con, tabela, nome, vistos) {
    let chave = `${tabela}|${nome.toLowerCase()}`
    if (!vistos.has(chave)) {
        let [[linha]] = await con.query("select id from ?? where nome = ? order by id limit 1", [tabela, nome])
        vistos.set(chave, linha?.id ?? (await con.query("insert into ?? (nome) values (?)", [tabela, nome]))[0].insertId)
    }
    return vistos.get(chave)
}

// pelo codigo de barras; sem ele, pelo nome
async function procurar(con, { nome, codigo_barras }) {
    if (codigo_barras) {
        let [[comCodigo]] = await con.query("select * from produtos where codigo_barras = ?", [codigo_barras])
        if (comCodigo) return comCodigo
    }
    let [mesmoNome] = await con.query("select * from produtos where nome = ? and (? is null or codigo_barras is null) limit 2", [nome, codigo_barras ?? null])
    if (mesmoNome.length > 1) throw new Error("há mais de um produto com este nome, usa o código de barras")
    return mesmoNome[0]
}

async function importarLinha(con, { categoria, fornecedor, estoque, ...dados }, usuarioId, vistos, registos) {
    let atual = await procurar(con, dados)
    if (categoria) dados.categoria_id = await idPorNome(con, "categorias", categoria, vistos)
    if (fornecedor) dados.fornecedor_id = await idPorNome(con, "fornecedores", fornecedor, vistos)

    if (!atual) {
        let novo = { estoque_minimo: 5, ...dados, estoque: estoque ?? 0 }
        let [{ insertId }] = await con.query("insert into produtos set ?", [novo])
        if (novo.estoque > 0) await registarMovimento(con, insertId, "entrada", novo.estoque, 0, novo.estoque, "Stock inicial", usuarioId)
        registos.push({ registoId: insertId, antes: null, depois: await auditoria.lerRegisto("produtos", insertId, con) })
        return "novo"
    }
    // o stock de um produto que ja existe nao se muda por aqui: entretanto pode ter havido vendas
    let mudou = Object.fromEntries(Object.entries(dados).filter(([campo, valor]) => !igual(atual[campo], valor)))
    if (Object.keys(mudou).length === 0) return "igual"
    let antes = await auditoria.lerRegisto("produtos", atual.id, con)
    await con.query("update produtos set ? where id = ?", [mudou, atual.id])
    registos.push({ registoId: atual.id, antes, depois: await auditoria.lerRegisto("produtos", atual.id, con) })
    return "mudar"
}

const DESFAZER = Symbol("desfazer")

// a experimentar faz tudo igual e no fim desfaz, para mostrar o que ia acontecer
// linhas: os dados ja conferidos, ou { erro }
async function importarProdutos(linhas, opcoes, tentativas = 3) {
    let { experimentar, usuarioId, ip } = opcoes
    let resultado = []
    let registos = []
    try {
        await transacao(async (con) => {
            let vistos = new Map()
            for (let linha of linhas) {
                if (linha.erro) {
                    resultado.push({ estado: "erro", mensagem: linha.erro })
                    continue
                }
                try {
                    resultado.push({ estado: await importarLinha(con, linha, usuarioId, vistos, registos) })
                } catch (erro) {
                    // os erros da base de dados desfazem tudo, menos o codigo repetido
                    if (erro.code && erro.code !== "ER_DUP_ENTRY") throw erro
                    resultado.push({ estado: "erro", mensagem: erro.code ? "já existe um produto com esse código de barras" : erro.message })
                }
            }
            if (experimentar) throw DESFAZER
        })
    } catch (erro) {
        // duas importacoes ao mesmo tempo podem travar-se uma a outra: ficou tudo desfeito, tenta outra vez
        if (erro.code === "ER_LOCK_DEADLOCK" && tentativas > 1) return importarProdutos(linhas, opcoes, tentativas - 1)
        if (erro !== DESFAZER) throw erro
        return resultado
    }
    for (let registo of registos) await auditoria.gravar({ usuarioId, acao: "importar", tabela: "produtos", ip, ...registo })
    return resultado
}

module.exports = { LINHAS, importarProdutos }
