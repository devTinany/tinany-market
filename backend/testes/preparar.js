// corre uma vez antes de todos os testes: cria a base de testes do zero
require("dotenv").config({ quiet: true })
const fs = require("fs")
const path = require("path")
const mysql = require("mysql2/promise")
const bcrypt = require("bcrypt")

const BASE = process.env.BASE_TESTE || "tinany_teste"

module.exports = async () => {
    let con = await mysql.createConnection({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        multipleStatements: true
    })
    try {
        await con.query(`drop database if exists ${BASE}`)
        await con.query(`create database ${BASE}`)
        await con.query(`use ${BASE}`)
        await con.query(fs.readFileSync(path.join(__dirname, "../database/esquema.sql"), "utf8"))

        let senha = await bcrypt.hash("Senha123!", 4)
        await con.query(
            `insert into usuarios (nome, email, senha, tipo, nivel_acesso_id) values
             ('Admin', 'admin@teste.ao', ?, 'admin', 1),
             ('Caixa', 'caixa@teste.ao', ?, 'funcionario', 3),
             ('Operador', 'operador@teste.ao', ?, 'funcionario', 4),
             ('Tentativas', 'tentativas@teste.ao', ?, 'funcionario', 3)`,
            [senha, senha, senha, senha]
        )
        await con.query("insert into categorias (nome) values ('Mercearia')")
        await con.query(
            `insert into produtos (nome, codigo_barras, categoria_id, preco, preco_custo, estoque) values
             ('Arroz 1kg', '1001', 1, 1500, 1000, 20),
             ('Leite 1L', '1002', 1, 800, 500, 10)`
        )
    } finally {
        await con.end()
    }
}
