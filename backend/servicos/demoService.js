const fs = require("fs")
const path = require("path")
const zlib = require("zlib")
const bcrypt = require("bcrypt")
const { escapeId } = require("mysql2")
const conexao = require("../database/conexao")
const { esquecerAcessos } = require("./memoria")
const { entrarNaLoja } = require("./chatService")
const { garantirTabela } = require("./auditoriaService")
const { garantirMigracao } = require("./migracaoService")
const { avisar } = require("./eventosService")

// modo de demonstracao: dados inventados que voltam ao inicio todas as noites
const ficheiro = path.join(__dirname, "..", "database", "demonstracao.sql.gz")
const ligada = () => process.env.DEMO === "1"
const visita = () => (process.env.DEMO_VISITA || "").trim().toLowerCase()
const dono = () => (process.env.DEMO_DONO || "").trim().toLowerCase()
const senhaDemo = () => process.env.DEMO_SENHA || require("crypto").randomBytes(24).toString("base64")
const campos = ["nome", "senha", "telefone", "data_nascimento", "genero", "localizacao", "codigo_postal"]
let aRepor = false

function lerDados() {
    let linhas = zlib.gunzipSync(fs.readFileSync(ficheiro)).toString("utf8").split("\n")
    let base = linhas.find(l => l.startsWith("-- base: "))?.slice(9)
    let frases = linhas.filter(l => l && !l.startsWith("--"))
    let tabelas = [...new Set(frases.filter(l => l.startsWith("DELETE FROM")).map(l => l.slice(13, -2)))]
    return { base, frases, tabelas }
}

async function criarEstado(con = conexao) {
    await con.query("create table if not exists demo_estado (id tinyint primary key, reposta_em datetime not null)")
}

// a conta do dono nao esta no ficheiro: e criada como admin e passa pelas reposicoes com a sua senha
async function lerDono(con) {
    if (!dono()) return null
    let [[conta]] = await con.query(`select ${campos.join(", ")} from usuarios where lower(email) = ?`, [dono()])
    return conta || null
}

async function porDono(con, conta) {
    if (!dono()) return
    let [[existe]] = await con.query("select id from usuarios where lower(email) = ?", [dono()])
    if (existe) return
    let [[nivel]] = await con.query("select id from niveis_acesso where nome = 'admin'")
    let dados = { ...(conta || { nome: process.env.DEMO_DONO_NOME || "Dono", senha: await bcrypt.hash(senhaDemo(), 10) }) }
    let [resultado] = await con.query("insert into usuarios set ?", [{ ...dados, email: dono(), tipo: "admin", nivel_acesso_id: nivel.id }])
    await entrarNaLoja(con, resultado.insertId)
}

// alguns produtos com a data a chegar ao fim, para se ver o aviso
async function porValidades(con) {
    let [produtos] = await con.query("select id, estoque from produtos where estoque >= 6 order by id limit 5")
    let dias = [-1, 2, 5, 12, 40]
    for (let [i, produto] of produtos.entries()) {
        await con.query(
            "insert into validades (produto_id, validade, quantidade) values (?, curdate() + interval ? day, ?)",
            [produto.id, dias[i], Math.min(produto.estoque, 4 + i * 2)]
        )
    }
}

async function reporDemonstracao() {
    if (aRepor) return
    aRepor = true
    let { base, frases, tabelas } = lerDados()
    let con = await conexao.getConnection()
    try {
        await criarEstado(con)
        await garantirTabela()
        for (let ficheiro of ["014_validades.sql", "015_devolucoes.sql", "016_vendas_sem_rede.sql"]) await garantirMigracao(ficheiro)
        await con.query("set foreign_key_checks = 0")
        await con.beginTransaction()
        let contaDono = await lerDono(con)
        for (let frase of frases) await con.query(frase)
        // as contas voltam ao inicio, por isso o que os visitantes fizeram deixa de fazer sentido
        await con.query("delete from auditoria")
        for (let tabela of ["validades", "devolucoes", "vendas_sem_rede"]) await con.query("delete from ??", [tabela])

        // o ultimo dia dos dados passa a ser hoje
        let [[{ dias }]] = await con.query("select datediff(curdate(), ?) as dias", [base])
        if (dias > 0) {
            let [colunas] = await con.query(
                `select table_name as tabela, group_concat(column_name) as nomes from information_schema.columns
                 where table_schema = database() and table_name in (?) and column_name <> 'data_nascimento'
                   and data_type in ('date', 'datetime', 'timestamp') group by table_name`,
                [tabelas]
            )
            for (let { tabela, nomes } of colunas) {
                let mudar = nomes.split(",").map(n => `${escapeId(n)} = ${escapeId(n)} + interval ${Number(dias)} day`)
                await con.query(`update ${escapeId(tabela)} set ${mudar.join(", ")}`)
            }
        }

        await porValidades(con)

        // as outras contas ficam com a senha que so o dono sabe
        await con.query("update usuarios set senha = ? where lower(email) <> ?", [await bcrypt.hash(senhaDemo(), 10), visita()])
        await porDono(con, contaDono)

        await con.query("replace into demo_estado values (1, now())")
        await con.commit()
        // os ecras abertos voltam a pedir tudo
        avisar("tudo")
    } catch (erro) {
        await con.rollback()
        throw erro
    } finally {
        await con.query("set foreign_key_checks = 1").catch(() => {})
        con.release()
        aRepor = false
    }
    esquecerAcessos()
}

// ve de 10 em 10 minutos se ja passou das 3 da manha desde a ultima vez
function ligarDemonstracao() {
    let ver = async () => {
        try {
            await criarEstado()
            let [[estado]] = await conexao.query(
                `select reposta_em < curdate() + interval 3 hour and now() >= curdate() + interval 3 hour as velha
                 from demo_estado where id = 1`
            )
            if (!estado || estado.velha) {
                await reporDemonstracao()
                console.log("Dados de demonstração repostos")
            } else {
                await porDono(conexao)
            }
        } catch (erro) {
            console.error("erro ao repor a demonstração:", erro.message)
        }
    }
    setTimeout(ver, 5 * 1000).unref()
    setInterval(ver, 10 * 60 * 1000).unref()
}

// o que a conta de visita nao pode fazer, para nao estragar a demonstracao aos outros
const fechado = [
    [/^\/usuarios(\/|$)/, ["POST", "PUT", "DELETE"]],
    [/^\/permissoes$/, ["PUT"]],
    [/^\/perfil(\/imagem|\/senha|\/sessoes)?$/, ["PUT", "DELETE"]],
    [/^\/copias(\/|$)/, ["GET", "POST", "PUT", "DELETE"]]
]

function bloqueadoNaDemo(req) {
    if (!ligada() || !visita() || req.usuario?.email?.toLowerCase() !== visita()) return false
    let caminho = req.originalUrl.split("?")[0].replace(/\/+$/, "") || "/"
    return fechado.some(([rota, metodos]) => rota.test(caminho) && metodos.includes(req.method))
}

module.exports = { ligada, reporDemonstracao, ligarDemonstracao, bloqueadoNaDemo }
