const conexao = require("../database/conexao")

const padrao = {
    tema: "claro", letra: "media", avisar_stock: true, avisar_mensagens: true,
    sino_toca: true, formato_data: "dma", hora_12: false, idioma: "pt"
}
const opcoes = {
    tema: ["claro", "escuro", "sistema"],
    letra: ["pequena", "media", "grande"],
    formato_data: ["dma", "amd"],
    idioma: ["pt", "en", "fr"]
}

async function lerPreferencias(usuarioId) {
    let [linhas] = await conexao.query("select * from configuracoes_usuario where usuario_id = ?", [usuarioId])
    if (linhas.length === 0) return { ...padrao }
    let campos = Object.keys(padrao).map(c => [c, opcoes[c] ? linhas[0][c] : Boolean(linhas[0][c])])
    return Object.fromEntries(campos)
}

// so aceita campos conhecidos com valores validos
function preferenciasValidas(dados) {
    let campos = Object.entries(dados || {})
    return campos.length > 0 && campos.every(([campo, valor]) =>
        Object.hasOwn(padrao, campo) && (opcoes[campo] ? opcoes[campo].includes(valor) : typeof valor === "boolean")
    )
}

async function guardarPreferencias(usuarioId, dados) {
    await conexao.query(
        "insert into configuracoes_usuario set ? on duplicate key update ?",
        [{ usuario_id: usuarioId, ...dados }, dados]
    )
    return lerPreferencias(usuarioId)
}

module.exports = { lerPreferencias, preferenciasValidas, guardarPreferencias }
