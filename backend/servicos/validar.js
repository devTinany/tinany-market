// verificacoes usadas em mais de uma rota
const texto = (v) => (typeof v === "string" ? v.trim() : "")
const emailValido = (v) => v.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
// o bcrypt so le os primeiros 72 bytes
const senhaValida = (v) => typeof v === "string" && v.length >= 6 && Buffer.byteLength(v) <= 72

function dataValida(d) {
    if (typeof d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false
    let data = new Date(d + "T00:00:00Z")
    return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(d)
}

module.exports = { texto, emailValido, senhaValida, dataValida }
