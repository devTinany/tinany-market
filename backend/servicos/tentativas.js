const { erroPedido } = require("./erros")

// tentativas falhadas nos ultimos 15 minutos, em memoria
const janela = 15 * 60 * 1000
const registos = new Map()

setInterval(() => {
    for (let [chave, r] of registos) if (r.ate <= Date.now()) registos.delete(chave)
}, janela).unref()

function contar(chave, maximo) {
    let r = registos.get(chave)
    if (!r || r.ate <= Date.now()) {
        r = { total: 0, ate: Date.now() + janela }
        registos.set(chave, r)
    }
    if (r.total >= maximo) {
        let minutos = Math.ceil((r.ate - Date.now()) / 60000)
        throw erroPedido(`demasiadas tentativas, tenta daqui a ${minutos} ${minutos === 1 ? "minuto" : "minutos"}`, 429)
    }
    r.total++
}

function descontar(chave) {
    let r = registos.get(chave)
    if (r && r.total > 0) r.total--
}

const esquecer = (chave) => registos.delete(chave)

module.exports = { contar, descontar, esquecer }
