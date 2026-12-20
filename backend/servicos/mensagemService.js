const conexao = require("../database/conexao")

const soDigitos = (texto) => String(texto || "").replace(/\D/g, "")

// numeros de Angola sem indicativo ficam com 244
function normalizar(telefone) {
    let numero = soDigitos(telefone).replace(/^00/, "")
    return numero.length === 9 ? "244" + numero : numero
}

const semTexto = {
    image: "[imagem]", audio: "[áudio]", video: "[vídeo]", document: "[documento]",
    sticker: "[autocolante]", location: "[localização]", contacts: "[contacto]"
}

const lista = (v) => (Array.isArray(v) ? v : [])

// o whatsapp pode mandar a mesma mensagem mais de uma vez
async function guardarMensagens(corpo) {
    let valores = lista(corpo?.entry).flatMap(e => lista(e?.changes)).map(m => m?.value || {})
    for (let valor of valores) {
        for (let m of lista(valor.messages)) {
            let telefone = soDigitos(m?.from)
            let segundos = Number(m?.timestamp)
            if (!m?.id || telefone.length < 6 || telefone.length > 15 || m.type === "reaction") continue

            let contacto = lista(valor.contacts).find(c => c?.wa_id === m.from)
            let texto = m.text?.body || m.button?.text || m[m.type]?.caption || semTexto[m.type] || "[mensagem]"
            await conexao.query(
                `insert into mensagens_whatsapp (codigo, telefone, nome, texto, recebida_em) values (?, ?, ?, ?, ?)
                 on duplicate key update id = id`,
                [String(m.id), telefone, contacto?.profile?.name?.slice(0, 150) || null, String(texto).slice(0, 5000),
                    segundos > 0 ? new Date(segundos * 1000) : new Date()]
            )
        }
    }
}

async function contarPorLer() {
    let [[{ total }]] = await conexao.query("select count(*) as total from mensagens_whatsapp where lida = 0")
    return total
}

async function clientesDosNumeros(numeros) {
    if (numeros.length === 0) return new Map()
    let [clientes] = await conexao.query(
        `select id, nome, telefone from clientes
         where right(regexp_replace(telefone, '[^0-9]', ''), 9) in (?) order by id desc`,
        [numeros.map(n => n.slice(-9))]
    )
    return new Map(clientes.map(c => [normalizar(c.telefone), { id: c.id, nome: c.nome }]))
}

async function listarConversas() {
    let [conversas] = await conexao.query(
        `select m.telefone, m.nome, m.texto, m.recebida_em, t.por_ler
         from (select telefone, sum(lida = 0) as por_ler from mensagens_whatsapp group by telefone) t
         join mensagens_whatsapp m on m.id = (
            select id from mensagens_whatsapp where telefone = t.telefone order by recebida_em desc, id desc limit 1
         )
         order by m.recebida_em desc, m.id desc limit 100`
    )
    let clientes = await clientesDosNumeros(conversas.map(c => c.telefone))
    return conversas.map(c => ({ ...c, por_ler: Number(c.por_ler), cliente: clientes.get(c.telefone) || null }))
}

async function verConversa(telefone) {
    let [mensagens] = await conexao.query(
        `select id, texto, lida, recebida_em from mensagens_whatsapp
         where telefone = ? order by recebida_em desc, id desc limit 100`,
        [telefone]
    )
    return mensagens.reverse()
}

// so ate a ultima que a pessoa viu, podem ter chegado outras
async function marcarLidas(telefone, ate) {
    await conexao.query("update mensagens_whatsapp set lida = 1 where telefone = ? and id <= ?", [telefone, ate])
}

module.exports = { guardarMensagens, contarPorLer, listarConversas, verConversa, marcarLidas }
