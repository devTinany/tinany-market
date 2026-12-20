require("dotenv").config()
const mysql = require("mysql2/promise")
// pool de ligacoes
const conexao = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_LIGACOES) || 10,
    queueLimit: 0
})


const testarConexao = async () => {
    try {
        await conexao.query('SELECT 1')
        console.log(" Conectado ao MySQL com sucesso!")
    } catch (erro) {
        console.log(" Erro ao conectar ao MySQL:", erro.message)
    }
}

testarConexao()
module.exports = conexao