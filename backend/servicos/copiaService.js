const fs = require("fs/promises")
const { createWriteStream, createReadStream, readdirSync } = require("fs")
const path = require("path")
const zlib = require("zlib")
const { spawn } = require("child_process")
const { pipeline } = require("stream/promises")
const { Transform } = require("stream")

const raiz = path.join(__dirname, "..")
const pasta = path.resolve(raiz, process.env.COPIAS_PASTA || "copias")
// segunda pasta, noutro disco ou numa pen; pode nao estar ligada
const extra = process.env.COPIAS_EXTRA ? path.resolve(raiz, process.env.COPIAS_EXTRA) : null
const formato = /^loja-(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})(\d{2})\.sql\.gz$/
const pastasFicheiros = ["uploads", "anexos"]

const hora = 60 * 60 * 1000
const dia = 24 * hora
let falhou = false
let extraFalhou = false
let aFazer = null

// no windows os programas do mysql costumam nao estar no caminho
function programa(nome) {
    if (process.env.MYSQL_BIN) return path.join(process.env.MYSQL_BIN, nome)
    let base = "C:/Program Files/MySQL"
    try {
        let versao = readdirSync(base).filter(p => p.startsWith("MySQL Server")).sort().at(-1)
        if (versao) return path.join(base, versao, "bin", `${nome}.exe`)
    } catch {
        // noutro sistema, usa o que estiver instalado
    }
    return nome
}

function abrirPrograma(nome, opcoes, stdio) {
    let ligacao = ["-h", process.env.DB_HOST, "-u", process.env.DB_USER, "--default-character-set=utf8mb4"]
    let processo = spawn(programa(nome), [...ligacao, ...opcoes, process.env.DB_DATABASE], {
        // a senha vai pelo ambiente, para nao aparecer na lista de programas
        env: { ...process.env, MYSQL_PWD: process.env.DB_PASSWORD }, stdio, windowsHide: true
    })
    let erros = ""
    processo.stderr.on("data", (d) => { erros = (erros + d).slice(-1000) })
    let fim = new Promise((resolve, reject) => {
        processo.on("error", reject)
        processo.on("close", (codigo) => (codigo === 0 ? resolve() : reject(new Error(`${nome}: ${erros.trim() || codigo}`))))
    })
    return { processo, fim }
}

function lerNome(nome) {
    let p = formato.exec(nome)
    if (!p) return null
    let [ano, mes, d, h, m, s] = p.slice(1).map(Number)
    return new Date(ano, mes - 1, d, h, m, s)
}

function novoNome(data = new Date()) {
    let dois = (n) => String(n).padStart(2, "0")
    return `loja-${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}-` +
        `${dois(data.getHours())}${dois(data.getMinutes())}${dois(data.getSeconds())}.sql.gz`
}

// da mais nova para a mais velha
async function listarCopias(onde = pasta) {
    let nomes = await fs.readdir(onde).catch(() => [])
    let copias = []
    for (let nome of nomes) {
        let feita = lerNome(nome)
        if (feita) copias.push({ nome, feita_em: feita, tamanho: (await fs.stat(path.join(onde, nome))).size })
    }
    return copias.sort((a, b) => b.feita_em - a.feita_em)
}

// ficam todas as de 2 dias, uma por dia durante 30 dias e uma por mes durante um ano
function copiasAMais(copias, agora = Date.now()) {
    let vistos = new Set()
    return copias.filter(({ nome, feita_em }, i) => {
        let idade = agora - feita_em
        // as mais novas ficam sempre, mesmo que a loja tenha estado fechada
        if (i < 5 || idade < 2 * dia) return false
        let chave = idade < 30 * dia ? nome.slice(5, 15) : idade < 366 * dia ? nome.slice(5, 12) : null
        if (!chave || vistos.has(chave)) return true
        vistos.add(chave)
        return false
    })
}

async function limparVelhas(onde) {
    for (let { nome } of copiasAMais(await listarCopias(onde))) await fs.rm(path.join(onde, nome), { force: true })
}

async function gravarBase(destino) {
    let { processo, fim } = abrirPrograma("mysqldump", ["--single-transaction", "--routines", "--triggers", "--no-tablespaces"], ["ignore", "pipe", "pipe"])
    let final = ""
    let ver = new Transform({
        transform(parte, _, seguir) {
            final = (final + parte.toString("latin1")).slice(-200)
            seguir(null, parte)
        }
    })
    await Promise.all([pipeline(processo.stdout, ver, zlib.createGzip(), createWriteStream(destino)), fim])
    if (!final.includes("Dump completed")) throw new Error("a cópia ficou a meio")
}

// as imagens nunca mudam de nome, so se copiam as que faltam
async function copiarFicheiros(onde) {
    for (let nome of pastasFicheiros) {
        await fs.cp(path.join(raiz, nome), path.join(onde, "ficheiros", nome), { recursive: true, force: false })
            .catch((erro) => { if (erro.code !== "ENOENT") throw erro })
    }
}

async function copiar(limpar) {
    await fs.mkdir(pasta, { recursive: true })
    let nome = novoNome()
    // so fica com o nome certo depois de acabada
    let parte = path.join(pasta, "a-fazer.parte")
    try {
        await gravarBase(parte)
        await fs.rename(parte, path.join(pasta, nome))
    } catch (erro) {
        await fs.rm(parte, { force: true })
        throw erro
    }
    await copiarFicheiros(pasta)
    if (limpar) await limparVelhas(pasta)

    if (extra) {
        try {
            await fs.mkdir(extra, { recursive: true })
            await fs.copyFile(path.join(pasta, nome), path.join(extra, nome))
            await copiarFicheiros(extra)
            if (limpar) await limparVelhas(extra)
            extraFalhou = false
        } catch (erro) {
            extraFalhou = true
            console.error("a cópia não chegou à segunda pasta:", erro.message)
        }
    }
    return nome
}

// duas ao mesmo tempo nao fazem sentido, a segunda espera pela primeira
function fazerCopia(limpar = true) {
    aFazer ??= copiar(limpar)
        .then((nome) => { falhou = false; return nome }, (erro) => { falhou = true; throw erro })
        .finally(() => { aFazer = null })
    return aFazer
}

async function estadoCopias() {
    let copias = await listarCopias()
    let velha = copias.length === 0 || Date.now() - copias[0].feita_em > 3 * dia
    return { copias, pasta, extra, falhou, extra_falhou: extraFalhou, atrasada: velha }
}

// enquanto o backend estiver ligado, uma de 6 em 6 horas
function ligarCopias() {
    let ver = async () => {
        try {
            let [ultima] = await listarCopias()
            if (!ultima || Date.now() - ultima.feita_em >= 6 * hora) console.log("Cópia de segurança feita: " + await fazerCopia())
        } catch (erro) {
            console.error("erro na cópia de segurança:", erro.message)
        }
    }
    setTimeout(ver, 20 * 1000).unref()
    setInterval(ver, hora / 2).unref()
}

async function caminhoCopia(nome) {
    if (!formato.test(nome)) return null
    let caminho = path.join(pasta, nome)
    return fs.access(caminho).then(() => caminho, () => null)
}

// as vistas vem marcadas com o dono de quando foram criadas (root, por exemplo)
// sem isso passam a ser de quem restaura, que no servidor e outro utilizador
function tirarDono() {
    let resto = ""
    let limpar = (linha) => (linha.startsWith("/*!50013 DEFINER=") ? "" : linha)
    return new Transform({
        transform(parte, _, seguir) {
            let linhas = (resto + parte.toString("latin1")).split("\n")
            resto = linhas.pop()
            seguir(null, Buffer.from(linhas.map(l => limpar(l) + "\n").join(""), "latin1"))
        },
        flush(seguir) { seguir(null, Buffer.from(limpar(resto), "latin1")) }
    })
}

// troca tudo o que esta na base de dados pelo que esta na copia
async function restaurarCopia(nome) {
    let { processo, fim } = abrirPrograma("mysql", [], ["pipe", "ignore", "pipe"])
    await Promise.all([pipeline(createReadStream(path.join(pasta, nome)), zlib.createGunzip(), tirarDono(), processo.stdin), fim])
    for (let p of pastasFicheiros) {
        await fs.cp(path.join(pasta, "ficheiros", p), path.join(raiz, p), { recursive: true, force: false })
            .catch((erro) => { if (erro.code !== "ENOENT") throw erro })
    }
}

module.exports = { pasta, ligarCopias, fazerCopia, listarCopias, copiasAMais, estadoCopias, caminhoCopia, restaurarCopia }
