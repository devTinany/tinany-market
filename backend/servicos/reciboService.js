const PDFDocument = require("pdfkit")

// o recibo sai no idioma de quem vendeu
const textos = {
    pt: {
        local: "pt-AO", tel: "tel", nif: "nif", numero: "recibo n", data: "data", vendedor: "vendedor", cliente: "cliente", nifCliente: "nif cliente",
        qtd: "qtd", produto: "produto", preco: "preço", total: "total", subtotal: "subtotal", desconto: "desconto", pago: "pago", troco: "troco",
        metodos: { dinheiro: "dinheiro", cartao: "cartão", multicaixa: "multicaixa express", transferencia: "transferência" },
        avisos: { pendente: "POR PAGAR", cancelada: "VENDA CANCELADA" },
        obrigado: "Obrigado pela preferência!", volte: "volte sempre"
    },
    en: {
        local: "en-GB", tel: "tel", nif: "tax id", numero: "receipt no", data: "date", vendedor: "seller", cliente: "customer", nifCliente: "customer tax id",
        qtd: "qty", produto: "product", preco: "price", total: "total", subtotal: "subtotal", desconto: "discount", pago: "paid", troco: "change",
        metodos: { dinheiro: "cash", cartao: "card", multicaixa: "multicaixa express", transferencia: "bank transfer" },
        avisos: { pendente: "UNPAID", cancelada: "SALE CANCELLED" },
        obrigado: "Thank you for choosing us!", volte: "come back soon"
    },
    fr: {
        local: "fr-FR", tel: "tél", nif: "nif", numero: "reçu n", data: "date", vendedor: "vendeur", cliente: "client", nifCliente: "nif client",
        qtd: "qté", produto: "produit", preco: "prix", total: "total", subtotal: "sous-total", desconto: "remise", pago: "payé", troco: "monnaie",
        metodos: { dinheiro: "espèces", cartao: "carte", multicaixa: "multicaixa express", transferencia: "virement" },
        avisos: { pendente: "À PAYER", cancelada: "VENTE ANNULÉE" },
        obrigado: "Merci de votre confiance !", volte: "à bientôt"
    }
}

const valor = (v) => Number(v).toFixed(2)
const somar = (lista, campo) => lista.reduce((acc, p) => acc + Number(p[campo]), 0)

// o que estiver vazio nas configuracoes nao sai no recibo
function contactosLoja({ endereco, telefone, nif, slogan }, t) {
    return [endereco, telefone && t.tel + ": " + telefone, nif && t.nif + ": " + nif, slogan].filter(Boolean)
}

function cabecalhoVenda(venda, t) {
    let linhas = [
        t.numero + ": " + venda.numero_venda,
        t.data + ": " + new Date(venda.data_venda).toLocaleString(t.local),
        t.vendedor + ": " + (venda.vendedor || "n/a")
    ]
    if (venda.cliente) linhas.push(t.cliente + ": " + venda.cliente)
    if (venda.cliente_nif) linhas.push(t.nifCliente + ": " + venda.cliente_nif)
    return linhas
}

function totaisVenda(venda, t) {
    let linhas = []
    if (venda.desconto > 0) {
        linhas.push([t.subtotal, venda.subtotal], [t.desconto, venda.desconto])
    }
    linhas.push([t.total, venda.total])
    if (venda.pagamentos.length > 0) {
        linhas.push([t.pago, somar(venda.pagamentos, "valor_pago")])
        let troco = somar(venda.pagamentos, "troco")
        if (troco > 0) linhas.push([t.troco, troco])
    }
    return linhas
}

function gerarReciboTexto(venda, loja, idioma) {
    let t = textos[idioma]
    let largura = 40
    let centrar = (texto) => " ".repeat(Math.max(0, Math.floor((largura - texto.length) / 2))) + texto
    let separador = "-".repeat(largura)

    let linhas = [
        centrar(loja.nome.toUpperCase()),
        ...contactosLoja(loja, t).map(centrar),
        separador,
        ...cabecalhoVenda(venda, t),
        separador,
        t.qtd.padEnd(5) + t.produto.padEnd(14) + t.preco.padStart(10) + t.total.padStart(11),
        separador
    ]
    for (let item of venda.itens) {
        linhas.push(
            String(item.quantidade).padEnd(5) + item.produto_nome.substring(0, 13).padEnd(14) +
            valor(item.preco_unitario).padStart(10) + valor(item.subtotal).padStart(11)
        )
    }
    linhas.push(separador)
    for (let [nome, quantia] of totaisVenda(venda, t)) {
        linhas.push((nome + ":").padEnd(15) + valor(quantia).padStart(22) + " kz")
    }
    for (let pag of venda.pagamentos) {
        linhas.push("  " + t.metodos[pag.metodo] + ": " + valor(pag.valor_pago) + " kz")
    }
    if (t.avisos[venda.status]) linhas.push(separador, centrar(t.avisos[venda.status]))
    linhas.push(separador, centrar(t.obrigado), centrar(t.volte))

    return linhas.join("\n")
}

function gerarReciboPDF(venda, loja, idioma) {
    let t = textos[idioma]
    return new Promise((resolve, reject) => {
        // a altura depende do numero de produtos
        let altura = 280 + venda.itens.length * 12 + venda.pagamentos.length * 10
        let doc = new PDFDocument({ size: [226, altura], margin: 10 })
        let partes = []

        doc.on("data", (parte) => partes.push(parte))
        doc.on("end", () => resolve(Buffer.concat(partes)))
        doc.on("error", reject)

        let risco = () => {
            doc.moveDown(0.5)
            doc.moveTo(10, doc.y).lineTo(216, doc.y).stroke()
            doc.moveDown(0.5)
        }
        // escreve as colunas todas na mesma linha
        let linhaItem = (qtd, nome, preco, total) => {
            let y = doc.y
            let cabe = { lineBreak: false }
            doc.text(qtd, 10, y, { ...cabe, width: 25 })
            doc.text(nome, 35, y, { ...cabe, width: 82, height: 9, ellipsis: true })
            doc.text(preco, 118, y, { ...cabe, width: 48, align: "right" })
            doc.text(total, 168, y, { ...cabe, width: 48, align: "right" })
            doc.x = 10
            doc.y = y + 12
        }

        doc.font("Helvetica-Bold").fontSize(12).text(loja.nome.toUpperCase(), { align: "center" })
        doc.font("Helvetica").fontSize(8)
        for (let linha of contactosLoja(loja, t)) doc.text(linha, { align: "center" })
        risco()

        for (let linha of cabecalhoVenda(venda, t)) doc.text(linha)
        risco()

        doc.fontSize(7).font("Helvetica-Bold")
        linhaItem(t.qtd, t.produto, t.preco, t.total)
        doc.font("Helvetica")
        for (let item of venda.itens) {
            linhaItem(String(item.quantidade), item.produto_nome, valor(item.preco_unitario), valor(item.subtotal))
        }
        risco()

        doc.fontSize(9).font("Helvetica-Bold")
        for (let [nome, quantia] of totaisVenda(venda, t)) {
            doc.text(`${nome}: ${valor(quantia)} kz`, { align: "right" })
        }
        doc.moveDown(0.5).fontSize(7).font("Helvetica")
        for (let pag of venda.pagamentos) {
            doc.text(`${t.metodos[pag.metodo]}: ${valor(pag.valor_pago)} kz`)
        }
        if (t.avisos[venda.status]) {
            doc.moveDown(0.5).fontSize(10).font("Helvetica-Bold").text(t.avisos[venda.status], { align: "center" })
        }
        risco()

        doc.fontSize(8).font("Helvetica-Bold").text(t.obrigado, { align: "center" })
        doc.fontSize(7).font("Helvetica").text(t.volte, { align: "center" })
        doc.end()
    })
}

module.exports = { gerarReciboTexto, gerarReciboPDF }
