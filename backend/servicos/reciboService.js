const conexao = require("../database/conexao")
const PDFDocument = require("pdfkit")

// dados da loja
const dadosLoja = {
    nome: "Supermercado ",
    endereco: "rua principal, n 123, luanda",
    telefone: "+244 939 365 621",
    nif: "123456789",
    slogan: "Qualidade e preco justo"
}


async function buscarDadosVenda(vendaId) {
    // buscar venda
    let [vendas] = await conexao.promise().query(`
        select v.*, u.nome as vendedor, c.nome as cliente, c.telefone as cliente_telefone, c.nif as cliente_nif
        from vendas v
        left join usuarios u on v.usuario_id = u.id
        left join clientes c on v.cliente_id = c.id
        where v.id = ?
    `, [vendaId])

    if (vendas.length === 0) return null

    let venda = vendas[0]

    // buscar itens da venda
    let [itens] = await conexao.promise().query(`
        select iv.*, p.nome as produto_nome
        from itens_venda iv
        join produtos p on iv.produto_id = p.id
        where iv.venda_id = ?
    `, [vendaId])

    // buscar pagamentos
    let [pagamentos] = await conexao.promise().query(`
        select * from pagamentos where venda_id = ?
    `, [vendaId])

    return {
        ...venda,
        itens: itens,
        pagamentos: pagamentos
    }
}

function gerarReciboTexto(dados) {
    let linhas = []
    let largura = 32
o
    function centralizar(texto) {
        let espacos = Math.floor((largura - texto.length) / 2)
        return " ".repeat(espacos) + texto
    }

    // função auxiliar para linha separadora
    function separador() {
        return "-".repeat(largura)
    }

    // cabeçalho
    linhas.push(centralizar(dadosLoja.nome.toUpperCase()))
    linhas.push(centralizar(dadosLoja.endereco))
    linhas.push(centralizar("tel: " + dadosLoja.telefone))
    linhas.push(centralizar("nif: " + dadosLoja.nif))
    linhas.push(separador())
    linhas.push(centralizar(dadosLoja.slogan))
    linhas.push(separador())

    // dados da venda
    linhas.push("recibo n: " + dados.numero_venda)
    linhas.push("data: " + new Date(dados.data_venda).toLocaleString("pt-AO"))
    linhas.push("vendedor: " + (dados.vendedor || "n/a"))
    if (dados.cliente) {
        linhas.push("cliente: " + dados.cliente)
        if (dados.cliente_nif) linhas.push("nif cliente: " + dados.cliente_nif)
    }
    linhas.push(separador())

    // itens
    linhas.push("qtd  produto          preco   total")
    linhas.push(separador())

    for (let item of dados.itens) {
        let qtd = String(item.quantidade).padEnd(5)
        let nome = item.produto_nome.substring(0, 16).padEnd(17)
        let preco = Number(item.preco_unitario).toFixed(2).padStart(7)
        let subtotal = Number(item.subtotal).toFixed(2).padStart(7)
        linhas.push(qtd + nome + preco + subtotal)
    }

    linhas.push(separador())

    // totais
    linhas.push("subtotal:          " + Number(dados.total).toFixed(2).padStart(10) + " kz")

    // descontos (se houver)
    let totalPagamentos = dados.pagamentos.reduce((acc, p) => acc + Number(p.valor_pago), 0)
    let trocoTotal = dados.pagamentos.reduce((acc, p) => acc + Number(p.troco), 0)

    if (trocoTotal > 0) {
        linhas.push("troco:             " + trocoTotal.toFixed(2).padStart(10) + " kz")
    }

    linhas.push(separador())
    linhas.push("total pago:        " + totalPagamentos.toFixed(2).padStart(10) + " kz")

    // métodos de pagamento
    linhas.push("")
    linhas.push("pagamento:")
    for (let pag of dados.pagamentos) {
        let metodo = pag.metodo
        if (metodo === "dinheiro") metodo = "dinheiro"
        else if (metodo === "cartao") metodo = "cartao"
        else if (metodo === "multicaixa") metodo = "multica express"
        else if (metodo === "transferencia") metodo = "transferencia"
        linhas.push("  " + metodo + ": " + Number(pag.valor_pago).toFixed(2) + " kz")
    }

    // rodapé
    linhas.push("")
    linhas.push(separador())
    linhas.push(centralizar("Obrigado pela preferencia!"))
    linhas.push(centralizar("volte sempre"))
    linhas.push(separador())
    linhas.push(centralizar(new Date().toLocaleString("pt-AO")))

    return linhas.join("\n")
}

// gerar recibo em pdf
function gerarReciboPDF(dados) {
    return new Promise((resolve, reject) => {
        try {
            let doc = new PDFDocument({ size: [226, 800], margins: { top: 10, bottom: 10, left: 10, right: 10 } })
            let buffers = []

            doc.on("data", buffers.push.bind(buffers))
            doc.on("end", () => resolve(Buffer.concat(buffers)))

            // cabeçalho
            doc.fontSize(12).font("Helvetica-Bold").text(dadosLoja.nome.toUpperCase(), { align: "center" })
            doc.fontSize(8).font("Helvetica").text(dadosLoja.endereco, { align: "center" })
            doc.text("tel: " + dadosLoja.telefone, { align: "center" })
            doc.text("nif: " + dadosLoja.nif, { align: "center" })
            doc.moveTo(10, doc.y + 5).lineTo(216, doc.y + 5).stroke()
            doc.moveDown(0.5)

            // dados da venda
            doc.fontSize(8).text("recibo n: " + dados.numero_venda)
            doc.text("data: " + new Date(dados.data_venda).toLocaleString("pt-AO"))
            doc.text("vendedor: " + (dados.vendedor || "n/a"))
            if (dados.cliente) {
                doc.text("cliente: " + dados.cliente)
            }
            doc.moveDown(0.5)
            doc.moveTo(10, doc.y).lineTo(216, doc.y).stroke()
            doc.moveDown(0.5)

            // tabela de itens
            doc.fontSize(7).font("Helvetica-Bold")
            doc.text("qtd", 10, doc.y, { width: 25 })
            doc.text("produto", 35, doc.y, { width: 100 })
            doc.text("preco", 135, doc.y, { width: 40, align: "right" })
            doc.text("total", 175, doc.y, { width: 40, align: "right" })
            doc.moveDown(0.3)
            doc.moveTo(10, doc.y).lineTo(216, doc.y).stroke()
            doc.moveDown(0.3)

            doc.font("Helvetica")
            for (let item of dados.itens) {
                doc.text(String(item.quantidade), 10, doc.y, { width: 25 })
                doc.text(item.produto_nome.substring(0, 20), 35, doc.y, { width: 100 })
                doc.text(Number(item.preco_unitario).toFixed(2), 135, doc.y, { width: 40, align: "right" })
                doc.text(Number(item.subtotal).toFixed(2), 175, doc.y, { width: 40, align: "right" })
                doc.moveDown(0.2)
            }

            doc.moveDown(0.3)
            doc.moveTo(10, doc.y).lineTo(216, doc.y).stroke()
            doc.moveDown(0.3)

            // totais
            doc.fontSize(9).font("Helvetica-Bold")
            doc.text("total: " + Number(dados.total).toFixed(2) + " kz", { align: "right" })

            let totalPagamentos = dados.pagamentos.reduce((acc, p) => acc + Number(p.valor_pago), 0)
            let trocoTotal = dados.pagamentos.reduce((acc, p) => acc + Number(p.troco), 0)

            doc.text("pago: " + totalPagamentos.toFixed(2) + " kz", { align: "right" })
            if (trocoTotal > 0) {
                doc.text("troco: " + trocoTotal.toFixed(2) + " kz", { align: "right" })
            }

            // métodos de pagamento
            doc.moveDown(0.5)
            doc.fontSize(7).font("Helvetica")
            for (let pag of dados.pagamentos) {
                doc.text(pag.metodo + ": " + Number(pag.valor_pago).toFixed(2) + " kz")
            }

          
            doc.moveDown(1)
            doc.moveTo(10, doc.y).lineTo(216, doc.y).stroke()
            doc.moveDown(0.5)
            doc.fontSize(8).font("Helvetica-Bold").text("obrigado pela preferencia!", { align: "center" })
            doc.fontSize(7).font("Helvetica").text("volte sempre", { align: "center" })

            doc.end()
        } catch (erro) {
            reject(erro)
        }
    })
}

module.exports = {
    buscarDadosVenda,
    gerarReciboTexto,
    gerarReciboPDF
}