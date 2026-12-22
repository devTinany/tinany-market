const { avisar } = require("../servicos/eventosService")

// depois de a rota responder com sucesso, avisa os ecras abertos do que mudou
function avisarDepois(...tipos) {
    return (req, res, next) => {
        res.once("finish", () => {
            if (res.statusCode >= 200 && res.statusCode < 300 && !res.get("Idempotent-Replayed")) {
                for (let tipo of tipos) avisar(tipo)
            }
        })
        next()
    }
}

module.exports = avisarDepois
