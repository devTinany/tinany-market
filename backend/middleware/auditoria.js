const { lerRegisto, gravar } = require("../servicos/auditoriaService")

// le a linha antes da rota mudar, e quando a rota responde com sucesso guarda o que mudou
// a resposta so sai depois de o registo estar gravado
// opcoes.onde: como achar a linha (por omissao o :id do caminho)
// opcoes.motivo: o texto que explica a mudanca, quando a rota o pede
function auditoria(tabela, acao, opcoes = {}) {
    let { onde = (req) => Number(req.params.id), motivo = (req) => req.body?.motivo } = opcoes

    return async (req, res, next) => {
        let chave = acao === "criar" ? null : onde(req)
        let valida = chave !== null && (typeof chave === "object" || (Number.isInteger(chave) && chave > 0))
        let antes = null
        try {
            if (valida) antes = await lerRegisto(tabela, chave)
        } catch (erro) {
            return next(erro)
        }

        let responder = res.json.bind(res)
        res.json = (corpo) => {
            if (res.statusCode >= 400) return responder(corpo)
            registar(corpo)
                .catch((erro) => console.error("erro ao gravar a auditoria:", erro.message))
                .finally(() => responder(corpo))
            return res
        }

        async function registar(corpo) {
            let registoId = valida && typeof chave === "number" ? chave : antes?.id ?? idCriado(corpo)
            let depois = acao === "apagar" || !registoId ? null : await lerRegisto(tabela, registoId)
            await gravar({
                usuarioId: req.usuario?.id, acao, tabela, registoId, antes, depois,
                motivo: motivo(req), ip: req.ip
            })
        }

        next()
    }
}

// as rotas de criar devolvem a linha nova, as vezes dentro de outro objeto
function idCriado(corpo) {
    if (!corpo || typeof corpo !== "object") return null
    if (Number.isInteger(corpo.id)) return corpo.id
    let dentro = Object.values(corpo).find(v => v && typeof v === "object" && Number.isInteger(v.id))
    return dentro?.id ?? null
}

module.exports = auditoria
