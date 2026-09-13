const mysql = require("mysql2")
//criaçao da conexao
const conexao = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "SENHA",
    database: "mercado"
})

conexao.connect((erro) => {
    if (erro) {
        console.log("Erro ao conectar ao MySQL:", erro.message)
        return
    }

    console.log("Conectado ao MySQL com sucesso!")
})
module.exports = conexao