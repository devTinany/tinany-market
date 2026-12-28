// api so para os testes do site (frontend/e2e): base propria, criada do zero de cada vez
const BASE = "tinany_e2e"
Object.assign(process.env, {
    BASE_TESTE: BASE, DB_DATABASE: BASE, DEMO: "", DEMO_DONO: "", DEMO_VISITA: "", EMAIL_USER: "", EMAIL_SENHA: "",
    JWT_SECRET: "so-para-os-testes-do-site-0123456789", FRONTEND_URL: "http://localhost:3101", LIMITE_PEDIDOS: "100000"
})

require("./preparar")()
    .then(() => require("../app").listen(3100, "127.0.0.1", () => console.log("api dos testes em http://127.0.0.1:3100")))
    .catch((erro) => {
        console.error(erro.message)
        process.exit(1)
    })
