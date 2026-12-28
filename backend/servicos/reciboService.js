const PDFDocument = require("pdfkit")

// o recibo sai no idioma de quem vendeu
const textos = {
    pt: {
        local: "pt-AO", tel: "tel", nif: "nif", numero: "recibo n", data: "data", vendedor: "vendedor", cliente: "cliente", nifCliente: "nif cliente",
        qtd: "qtd", produto: "produto", preco: "preço", total: "total", subtotal: "subtotal", desconto: "desconto", pago: "pago", troco: "troco", devolvido: "devolvido", taxa: "taxa", base: "base", iva: "iva",
        metodos: { dinheiro: "dinheiro", cartao: "cartão", multicaixa: "multicaixa express", transferencia: "transferência" },
        avisos: { pendente: "POR PAGAR", cancelada: "VENDA CANCELADA" },
        obrigado: "Obrigado pela preferência!", volte: "volte sempre"
    },
    en: {
        local: "en-GB", tel: "tel", nif: "tax id", numero: "receipt no", data: "date", vendedor: "seller", cliente: "customer", nifCliente: "customer tax id",
        qtd: "qty", produto: "product", preco: "price", total: "total", subtotal: "subtotal", desconto: "discount", pago: "paid", troco: "change", devolvido: "returned", taxa: "rate", base: "net", iva: "vat",
        metodos: { dinheiro: "cash", cartao: "card", multicaixa: "multicaixa express", transferencia: "bank transfer" },
        avisos: { pendente: "UNPAID", cancelada: "SALE CANCELLED" },
        obrigado: "Thank you for choosing us!", volte: "come back soon"
    },
    fr: {
        local: "fr-FR", tel: "tél", nif: "nif", numero: "reçu n", data: "date", vendedor: "vendeur", cliente: "client", nifCliente: "nif client",
        qtd: "qté", produto: "produit", preco: "prix", total: "total", subtotal: "sous-total", desconto: "remise", pago: "payé", troco: "monnaie", devolvido: "retourné", taxa: "taux", base: "base", iva: "tva",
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
    // o total ja e so o que o cliente levou
    if (venda.devolucoes?.length > 0) linhas.push([t.devolvido, somar(venda.devolucoes, "valor")])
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
    if (venda.iva.length > 0) {
        linhas.push(separador, t.taxa.padEnd(12) + t.base.padStart(14) + t.iva.padStart(14))
        for (let i of venda.iva) linhas.push((i.taxa + "%").padEnd(12) + valor(i.base).padStart(14) + valor(i.iva).padStart(14))
    }
    if (t.avisos[venda.status]) linhas.push(separador, centrar(t.avisos[venda.status]))
    linhas.push(separador, centrar(t.obrigado), centrar(t.volte))

    return linhas.join("\n")
}

// em pontos: largura do papel e margem que a cabeca da impressora nao alcanca
const papeis = { 80: { largura: 226, margem: 11 }, 58: { largura: 164, margem: 14 } }

function desenharRecibo(doc, venda, loja, t) {
    let margem = doc.page.margins.left
    let util = doc.page.width - margem * 2

    let letra = (tamanho, forte) => doc.font(forte ? "Helvetica-Bold" : "Helvetica").fontSize(tamanho)
    let centro = (texto) => doc.text(texto, { align: "center" })
    let risco = () => {
        doc.moveDown(0.5)
        doc.moveTo(margem, doc.y).lineTo(margem + util, doc.y).stroke()
        doc.moveDown(0.5)
    }
    // a primeira encosta a esquerda e as outras a direita; valores grandes empurram a do meio
    let colunas = (...textos) => {
        let y = doc.y
        let ultima = doc.widthOfString(textos.at(-1))
        textos.forEach((texto, i) => {
            let fim = util * (i + 1) / textos.length
            if (i < textos.length - 1) fim = Math.min(fim, util - ultima - 6)
            doc.text(texto, margem + (i === 0 ? 0 : fim - doc.widthOfString(texto)), y, { lineBreak: false })
        })
        doc.x = margem
        doc.y = y + doc.currentLineHeight(true) + 1
    }

    letra(12, true)
    centro(loja.nome.toUpperCase())
    letra(8)
    contactosLoja(loja, t).forEach(centro)
    risco()
    for (let linha of cabecalhoVenda(venda, t)) doc.text(linha)
    risco()

    for (let item of venda.itens) {
        letra(8, true)
        doc.text(item.produto_nome)
        letra(8)
        let taxa = item.iva === null ? [] : [item.iva + "%"]
        colunas(`${item.quantidade} x ${valor(item.preco_unitario)}`, ...taxa, valor(item.subtotal))
    }
    risco()

    for (let [nome, quantia] of totaisVenda(venda, t)) {
        letra(nome === t.total ? 11 : 8, nome === t.total)
        colunas(nome, valor(quantia) + " kz")
    }
    doc.moveDown(0.3)
    letra(8)
    for (let pag of venda.pagamentos) colunas(t.metodos[pag.metodo], valor(pag.valor_pago) + " kz")

    if (venda.iva.length > 0) {
        risco()
        letra(8, true)
        colunas(t.taxa, t.base, t.iva)
        letra(8)
        for (let i of venda.iva) colunas(i.taxa + "%", valor(i.base), valor(i.iva))
    }
    if (t.avisos[venda.status]) {
        doc.moveDown(0.5)
        letra(11, true)
        centro(t.avisos[venda.status])
    }
    risco()
    letra(8, true)
    centro(t.obrigado)
    letra(8)
    centro(t.volte)
}

function gerarReciboPDF(venda, loja, idioma) {
    let { largura, margem } = papeis[loja.papel]
    let novo = (altura) => new PDFDocument({ size: [largura, altura], margin: margem })

    // desenha uma vez so para medir, para nao gastar papel em branco
    let medida = novo(14000)
    desenharRecibo(medida, venda, loja, textos[idioma])
    // mais baixo do que largo, a impressora virava a folha
    let altura = Math.max(largura + 1, Math.ceil(medida.y) + margem * 2)

    return new Promise((resolve, reject) => {
        let doc = novo(altura)
        let partes = []
        doc.on("data", (parte) => partes.push(parte))
        doc.on("end", () => resolve(Buffer.concat(partes)))
        doc.on("error", reject)
        desenharRecibo(doc, venda, loja, textos[idioma])
        doc.end()
    })
}

module.exports = { gerarReciboTexto, gerarReciboPDF }
