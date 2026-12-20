// erro com mensagem que pode ser mostrada ao utilizador
function erroPedido(mensagem, estado = 400) {
    return Object.assign(new Error(mensagem), { estado })
}

function responderErro(res, erro, mensagem) {
    if (erro.estado) return res.status(erro.estado).json({ mensagem: erro.message })
    console.error(mensagem + ":", erro)
    res.status(500).json({ mensagem })
}

module.exports = { erroPedido, responderErro }
