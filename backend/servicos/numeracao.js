// numeros de venda e de encomenda pela hora; se calharem no mesmo instante, avanca um
let ultimo = 0

function novoNumero(prefixo) {
    ultimo = Math.max(Date.now(), ultimo + 1)
    return `${prefixo}-${ultimo}`
}

module.exports = { novoNumero }
