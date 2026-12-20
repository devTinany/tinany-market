// guarda por 5 segundos o que se le em todos os pedidos (sessao e permissoes)
const duracao = 5000
const guardados = new Map()

setInterval(() => {
    for (let [chave, g] of guardados) if (g.ate <= Date.now()) guardados.delete(chave)
}, duracao).unref()

// pedidos iguais ao mesmo tempo esperam pela mesma resposta
function lembrar(chave, ler) {
    let atual = guardados.get(chave)
    if (atual && atual.ate > Date.now()) return atual.valor

    let novo = { valor: ler(), ate: Date.now() + duracao }
    guardados.set(chave, novo)
    novo.valor.catch(() => { if (guardados.get(chave) === novo) guardados.delete(chave) })
    return novo.valor
}

// sem guardar nada: quem pede o mesmo enquanto se calcula recebe o mesmo resultado
const aCalcular = new Map()
function partilhar(chave, ler) {
    if (!aCalcular.has(chave)) aCalcular.set(chave, ler().finally(() => aCalcular.delete(chave)))
    return aCalcular.get(chave)
}

// chamar sempre que mude uma conta, uma sessao ou uma permissao
const esquecerAcessos = () => guardados.clear()

module.exports = { lembrar, partilhar, esquecerAcessos }
