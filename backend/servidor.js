require("dotenv").config()
const express = require("express")
const cors = require("cors")

if (!process.env.JWT_SECRET) {
    console.error("falta o JWT_SECRET no .env")
    process.exit(1)
}

const app = express()
app.use(express.json())
app.use(cors())

app.use("/", require("./routes/login"))
app.use("/usuarios", require("./routes/usuarios"))
app.use("/produtos", require("./routes/produtos"))
app.use("/estoque", require("./routes/estoque"))
app.use("/categorias", require("./routes/categorias"))
app.use("/fornecedores", require("./routes/fornecedores"))
app.use("/clientes", require("./routes/clientes"))
app.use("/carrinho", require("./routes/carrinho"))
app.use("/vendas", require("./routes/vendas"))
app.use("/caixa", require("./routes/caixa"))
app.use("/relatorios", require("./routes/relatorios"))
app.use("/", require("./routes/acessos"))
app.use("/promocoes", require("./routes/promocoes"))
app.use("/encomendas", require("./routes/encomendas"))
app.use("/api/dashboard", require("./routes/dashboard"))

const porta = process.env.PORT || 3000
app.listen(porta, () => {
    console.log("Servidor ligado na porta " + porta)
})
