const PDFDocument = require("pdfkit")

// dados da loja
const dadosLoja = {
    nome: "Supermercado",
    endereco: "rua principal, n 123, luanda",
    telefone: "+244 939 365 621",
    nif: "123456789",
    slogan: "Qualidade e preço justo"
}

const metodos = { dinheiro: "dinheiro", cartao: "cartão", multicaixa: "multicaixa express", transferencia: "transferência" }
const avisos = { pendente: "POR PAGAR", cancelada: "VENDA CANCELADA" }

const valor = (v) => Number(v).toFixed(2)
const somar = (lista, campo) => lista.reduce((acc, p) => acc + Number(p[campo]), 0)

function cabecalhoVenda(venda) {
    let linhas = [
        "recibo n: " + venda.numero_venda,
        "data: " + new Date(venda.data_venda).toLocaleString("pt-AO"),
        "vendedor: " + (venda.vendedor || "n/a")
    ]
    if (venda.cliente) linhas.push("cliente: " + venda.cliente)
    if (venda.cliente_nif) linhas.push("nif cliente: " + venda.cliente_nif)
    return linhas
}

function totaisVenda(venda) {
    let linhas = []
    if (venda.desconto > 0) {
        linhas.push(["subtotal", venda.subtotal], ["desconto", venda.desconto])
    }
    linhas.push(["total", venda.total])
    if (venda.pagamentos.length > 0) {
        linhas.push(["pago", somar(venda.pagamentos, "valor_pago")])
        let troco = somar(venda.pagamentos, "troco")
        if (troco > 0) linhas.push(["troco", troco])
    }
    return linhas
}

function gerarReciboTexto(venda) {
    let largura = 40
    let centrar = (texto) => " ".repeat(Math.max(0, Math.floor((largura - texto.length) / 2))) + texto
    let separador = "-".repeat(largura)

    let linhas = [
        centrar(dadosLoja.nome.toUpperCase()),
        centrar(dadosLoja.endereco),
        centrar("tel: " + dadosLoja.telefone),
        centrar("nif: " + dadosLoja.nif),
        separador,
        centrar(dadosLoja.slogan),
        separador,
        ...cabecalhoVenda(venda),
        separador,
        "qtd  produto" + "preço".padStart(17) + "total".padStart(11),
        separador
    ]
    for (let item of venda.itens) {
        linhas.push(
            String(item.quantidade).padEnd(5) + item.produto_nome.substring(0, 13).padEnd(14) +
            valor(item.preco_unitario).padStart(10) + valor(item.subtotal).padStart(11)
        )
    }
    linhas.push(separador)
    for (let [nome, quantia] of totaisVenda(venda)) {
        linhas.push((nome + ":").padEnd(15) + valor(quantia).padStart(22) + " kz")
    }
    for (let pag of venda.pagamentos) {
        linhas.push("  " + metodos[pag.metodo] + ": " + valor(pag.valor_pago) + " kz")
    }
    if (avisos[venda.status]) linhas.push(separador, centrar(avisos[venda.status]))
    linhas.push(separador, centrar("Obrigado pela preferência!"), centrar("volte sempre"))

    return linhas.join("\n")
}

function gerarReciboPDF(venda) {
    return new Promise((resolve, reject) => {
        // a altura depende do numero de produtos
        let altura = 250 + venda.itens.length * 12 + venda.pagamentos.length * 10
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

        doc.font("Helvetica-Bold").fontSize(12).text(dadosLoja.nome.toUpperCase(), { align: "center" })
        doc.font("Helvetica").fontSize(8)
        doc.text(dadosLoja.endereco, { align: "center" })
        doc.text("tel: " + dadosLoja.telefone, { align: "center" })
        doc.text("nif: " + dadosLoja.nif, { align: "center" })
        risco()

        for (let linha of cabecalhoVenda(venda)) doc.text(linha)
        risco()

        doc.fontSize(7).font("Helvetica-Bold")
        linhaItem("qtd", "produto", "preço", "total")
        doc.font("Helvetica")
        for (let item of venda.itens) {
            linhaItem(String(item.quantidade), item.produto_nome, valor(item.preco_unitario), valor(item.subtotal))
        }
        risco()

        doc.fontSize(9).font("Helvetica-Bold")
        for (let [nome, quantia] of totaisVenda(venda)) {
            doc.text(`${nome}: ${valor(quantia)} kz`, { align: "right" })
        }
        doc.moveDown(0.5).fontSize(7).font("Helvetica")
        for (let pag of venda.pagamentos) {
            doc.text(`${metodos[pag.metodo]}: ${valor(pag.valor_pago)} kz`)
        }
        if (avisos[venda.status]) {
            doc.moveDown(0.5).fontSize(10).font("Helvetica-Bold").text(avisos[venda.status], { align: "center" })
        }
        risco()

        doc.fontSize(8).font("Helvetica-Bold").text("obrigado pela preferência!", { align: "center" })
        doc.fontSize(7).font("Helvetica").text("volte sempre", { align: "center" })
        doc.end()
    })
}

module.exports = { gerarReciboTexto, gerarReciboPDF }
