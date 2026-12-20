const taxas = [14, 7, 5, 0]

const centimos = (valor) => Math.round(Number(valor || 0) * 100)

// valor de cada produto depois dos descontos; a soma da sempre o total da venda
function repartirDesconto(itens, desconto) {
    let valores = itens.map(item => centimos(item.subtotal) - centimos(item.desconto))
    let total = valores.reduce((acc, v) => acc + v, 0)
    let resto = centimos(desconto) - itens.reduce((acc, item) => acc + centimos(item.desconto), 0)

    let partes = valores.map(v => (total > 0 ? Math.floor(resto * v / total) : 0))
    let sobra = resto - partes.reduce((acc, p) => acc + p, 0)
    // os centimos que sobram do arredondamento
    for (let i = 0; i < partes.length && sobra > 0; i++) {
        let mais = Math.min(sobra, valores[i] - partes[i])
        partes[i] += mais
        sobra -= mais
    }
    return valores.map((v, i) => (v - partes[i]) / 100)
}

// uma linha por taxa, com o valor sem iva e o iva que ja esta no preco
function resumoIva(itens) {
    let grupos = new Map()
    for (let item of itens) {
        if (item.iva === null) continue
        grupos.set(item.iva, (grupos.get(item.iva) || 0) + centimos(item.a_pagar))
    }
    return [...grupos].sort(([a], [b]) => b - a).map(([taxa, valor]) => {
        let iva = Math.round(valor * taxa / (100 + taxa))
        return { taxa, base: (valor - iva) / 100, iva: iva / 100 }
    })
}

module.exports = { taxas, repartirDesconto, resumoIva }
