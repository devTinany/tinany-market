const crypto = require("crypto")
const conexao = require("../database/conexao")
const { garantirMigracao } = require("../servicos/migracaoService")

// o cliente manda uma chave unica no cabecalho Idempotency-Key
// se o mesmo pedido chegar outra vez (a internet falhou e carregou de novo), devolve a primeira resposta
// sem chave o pedido corre como sempre
const formato = /^[A-Za-z0-9_-]{8,64}$/

let ultimaLimpeza = 0
async function limparVelhas() {
    if (Date.now() - ultimaLimpeza < 60 * 60 * 1000) return
    ultimaLimpeza = Date.now()
    await conexao.query("delete from idempotencia where criado_em < now() - interval 1 day")
}

function idempotencia() {
    return async (req, res, next) => {
        let chave = req.get("Idempotency-Key")
        if (chave === undefined) return next()
        if (!formato.test(chave)) return res.status(400).json({ mensagem: "chave do pedido inválida" })

        let usuarioId = req.usuario.id
        let rota = `${req.method} ${req.originalUrl.split("?")[0]}`.slice(0, 150)
        // o mesmo pedido tem de vir com os mesmos dados
        let impressao = crypto.createHash("sha256").update(rota + JSON.stringify(req.body ?? null)).digest("hex")

        try {
            await garantirMigracao("012_idempotencia.sql")
            await limparVelhas()
            await conexao.query("insert into idempotencia (usuario_id, chave, rota, impressao) values (?, ?, ?, ?)", [usuarioId, chave, rota, impressao])
        } catch (erro) {
            if (erro.code !== "ER_DUP_ENTRY") return next(erro)
            return repetido(req, res, next, usuarioId, chave, impressao)
        }

        // guarda a resposta antes de a mandar; se correu mal apaga a chave para se poder tentar outra vez
        let responder = res.json.bind(res)
        res.json = (corpo) => {
            let correu = res.statusCode >= 200 && res.statusCode < 300
            let guardar = correu
                ? conexao.query("update idempotencia set estado = 'feito', codigo = ?, resposta = ? where usuario_id = ? and chave = ?", [res.statusCode, JSON.stringify(corpo ?? null), usuarioId, chave])
                : conexao.query("delete from idempotencia where usuario_id = ? and chave = ?", [usuarioId, chave])
            guardar
                .catch((erro) => console.error("erro ao guardar a resposta do pedido:", erro.message))
                .finally(() => responder(corpo))
            return res
        }
        next()
    }
}

async function repetido(req, res, next, usuarioId, chave, impressao) {
    try {
        let [[pedido]] = await conexao.query(`select impressao, estado, codigo, resposta, criado_em < now() - interval 2 minute as parado
             from idempotencia where usuario_id = ? and chave = ?`, [usuarioId, chave])
        // a linha pode ter sido apagada entre o insert e o select: o primeiro pedido falhou
        if (!pedido) return res.status(409).json({ mensagem: "o pedido anterior falhou, tenta outra vez" })
        if (pedido.impressao !== impressao) return res.status(422).json({ mensagem: "esta chave já foi usada noutro pedido" })
        if (pedido.estado !== "feito") {
            // o servidor pode ter ido abaixo a meio: passado um bocado deixa tentar outra vez
            if (pedido.parado) await conexao.query("delete from idempotencia where usuario_id = ? and chave = ? and estado <> 'feito'", [usuarioId, chave])
            return res.status(409).json({ mensagem: "este pedido ainda está a ser tratado" })
        }
        let resposta = typeof pedido.resposta === "string" ? JSON.parse(pedido.resposta) : pedido.resposta
        res.set("Idempotent-Replayed", "true").status(pedido.codigo).json(resposta)
    } catch (erro) {
        next(erro)
    }
}

module.exports = idempotencia
