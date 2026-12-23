require("dotenv").config()
const express = require("express")
const cors = require("cors")
const swagger = require("swagger-ui-express")
const { pasta } = require("./servicos/imagemService")
const documentacao = require("./docs/openapi")
const limitarPedidos = require("./middleware/limite")

const app = express()
app.disable("x-powered-by")
// atras de um proxy (nginx, por exemplo) o ip verdadeiro vem no cabecalho
if (process.env.PROXY === "1") app.set("trust proxy", 1)

// a api so devolve json e ficheiros: o navegador nao precisa de correr nada vindo daqui
const politica = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
// a pagina /docs precisa dos seus scripts e estilos
const politicaDocs = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"

app.use((req, res, next) => {
    res.set({
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": req.path.startsWith("/docs") ? politicaDocs : politica,
        "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
        "Cross-Origin-Opener-Policy": "same-origin",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()"
    })
    next()
})

// so o nosso site pode usar a api; em desenvolvimento tambem o localhost
const origens = [process.env.FRONTEND_URL?.replace(/\/$/, "")].filter(Boolean)
if (process.env.NODE_ENV !== "production") origens.push(/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/)
app.use(cors({ origin: origens, maxAge: 600 }))
app.use(limitarPedidos())
// a assinatura do whatsapp confere-se com o texto original, antes do json
app.use("/whatsapp/webhook", express.raw({ type: "*/*" }), require("./routes/webhook"))
app.use(express.json({ limit: "100kb" }))

app.use("/", require("./routes/login"))
app.use("/usuarios", require("./routes/usuarios"))
app.use("/perfil", require("./routes/perfil"))
app.use("/loja", require("./routes/loja"))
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
app.use("/notificacoes", require("./routes/notificacoes"))
app.use("/mensagens", require("./routes/mensagens"))
app.use("/chat", require("./routes/chat"))
app.use("/copias", require("./routes/copias"))
app.use("/auditoria", require("./routes/auditoria"))
app.use("/eventos", require("./routes/eventos"))
app.use("/api/dashboard", require("./routes/dashboard"))
app.use("/uploads", express.static(pasta))

// documentacao da api, para ver e experimentar as rotas no navegador
app.get("/docs/openapi.json", (req, res) => res.json(documentacao))
app.use("/docs", swagger.serve, swagger.setup(documentacao, {
    customSiteTitle: "Tinany Market API",
    customCss: ".swagger-ui .topbar { display: none }",
    swaggerOptions: { persistAuthorization: true, deepLinking: true, docExpansion: "none", tryItOutEnabled: false }
}))

app.use((erro, req, res, next) => {
    if (res.headersSent) return next(erro)
    if (erro.status === 413) return res.status(413).json({ mensagem: `o ficheiro é demasiado grande (máximo ${Math.ceil(erro.limit / 1048576)} MB)` })
    if (erro.status === 400) return res.status(400).json({ mensagem: "pedido inválido" })
    console.error(erro)
    res.status(500).json({ mensagem: "erro no servidor" })
})

module.exports = app
