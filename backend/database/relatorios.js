const mysql = require("mysql2/promise")

// ligacoes a parte: um relatorio grande nao pode deixar as vendas a espera
module.exports = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    connectionLimit: 4
})
