const fs = require("fs")
const path = require("path")
const conexao = require("../database/conexao")

// bases que ja existiam podem nao ter as tabelas novas: corre a migracao uma vez
// so serve para migracoes com "create table if not exists", que se podem repetir
const feitas = new Map()

function garantirMigracao(ficheiro) {
    if (!feitas.has(ficheiro)) {
        let texto = fs.readFileSync(path.join(__dirname, "../database/migracoes", ficheiro), "utf8").replace(/^set names .*;$/m, "")
        feitas.set(ficheiro, conexao.query(texto).catch((erro) => {
            feitas.delete(ficheiro)
            throw erro
        }))
    }
    return feitas.get(ficheiro)
}

module.exports = { garantirMigracao }
