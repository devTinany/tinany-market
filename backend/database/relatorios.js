const mysql = require("mysql2/promise")

// ligacoes a parte: um relatorio grande nao pode deixar as vendas a espera
module.exports = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectTimeout: 30000,
    database: process.env.DB_DATABASE,
    connectionLimit: 4,
    ssl: process.env.DB_SSL === "1" ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
    allowPublicKeyRetrieval: process.env.DB_CHAVE_PUBLICA === "1"
})
