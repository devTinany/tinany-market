const { EventEmitter } = require("events")

// avisos de que algo mudou, para os ecras abertos se atualizarem sozinhos
// o aviso so diz o que mudou (vendas, stock...): cada ecra volta a pedir os dados com as suas permissoes
// fica na memoria deste servidor; com varios servidores era preciso um canal comum (redis, por exemplo)
const tipos = ["vendas", "stock", "caixa", "clientes", "tudo"]
const quadro = new EventEmitter()
quadro.setMaxListeners(0)

function avisar(tipo) {
    if (!tipos.includes(tipo)) throw new Error(`aviso desconhecido: ${tipo}`)
    quadro.emit("mudanca", { tipo, em: Date.now() })
}

function ouvir(fn) {
    quadro.on("mudanca", fn)
    return () => quadro.off("mudanca", fn)
}

module.exports = { tipos, avisar, ouvir }
