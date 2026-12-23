require("dotenv").config()
const mysql = require("mysql2/promise")
// pool de ligacoes
const conexao = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    // a base gratis na nuvem adormece e pode levar uns segundos a acordar
    connectTimeout: 30000,
    database: process.env.DB_DATABASE,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_LIGACOES) || 10,
    queueLimit: 0,
    // bases na nuvem (TiDB, por exemplo) so aceitam ligacoes cifradas
    ssl: process.env.DB_SSL === "1" ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
    // so no docker: a base esta na mesma rede fechada e a ligacao nao e cifrada
    allowPublicKeyRetrieval: process.env.DB_CHAVE_PUBLICA === "1"
})


const testarConexao = async () => {
    try {
        await conexao.query('SELECT 1')
        console.log("Conectado ao MySQL com sucesso!")
    } catch (erro) {
        console.log("Erro ao conectar ao MySQL:", erro.message)
    }
}

// nos testes nao e preciso esta mensagem
if (process.env.NODE_ENV !== "test") testarConexao()
module.exports = conexao