const fs = require("fs")
const path = require("path")
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true })
const mysql = require("mysql2")
const conexao = require("../database/conexao")

// escreve database/esquema.sql com a estrutura da base atual, sem os dados da loja
// correr depois de cada migracao nova
const ficheiro = path.join(__dirname, "..", "database", "esquema.sql")
const ultima = fs.readdirSync(path.join(__dirname, "..", "database", "migracoes")).filter(f => f.endsWith(".sql")).sort().pop()

const linhas = (rows, campos) => rows.map(r => "(" + campos.map(c => mysql.escape(r[c])).join(", ") + ")").join(",\n")

async function gerar() {
    let [objetos] = await conexao.query(
        `select table_name as nome, table_type as tipo from information_schema.tables
         where table_schema = database() and table_name <> 'demo_estado' order by table_name`
    )
    let tabelas = [], vistas = []
    for (let { nome, tipo } of objetos) {
        if (tipo === "VIEW") {
            let [[v]] = await conexao.query("show create view ??", [nome])
            vistas.push(v["Create View"]
                .replace(/ ALGORITHM=\w+/, "")
                .replace(/ DEFINER=`[^`]*`@`[^`]*`/, "")
                .replace(/ SQL SECURITY DEFINER/, "")
                .replace(new RegExp("`" + process.env.DB_DATABASE + "`\\.", "g"), "") + ";")
        } else {
            let [[t]] = await conexao.query("show create table ??", [nome])
            tabelas.push(t["Create Table"].replace(/ AUTO_INCREMENT=\d+/, "") + ";")
        }
    }
    let [niveis] = await conexao.query("select id, nome, descricao from niveis_acesso order by id")
    let [permissoes] = await conexao.query("select nivel_acesso_id, modulo, acao, permitido from permissoes order by id")

    let texto = `-- cria as tabelas da loja numa base de dados vazia
-- ja inclui as migracoes ate ${ultima}, numa base nova nao e preciso corre-las
-- feito com: npm run gerar-esquema
--
-- 1. criar a base:  create database mercado character set utf8mb4 collate utf8mb4_0900_ai_ci;
-- 2. correr:        mysql -u root -p mercado < database/esquema.sql
-- 3. criar o admin: npm run criar-admin

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

${tabelas.join("\n\n")}

SET FOREIGN_KEY_CHECKS = 1;

${vistas.join("\n\n")}

-- dados de que o sistema precisa para funcionar

INSERT INTO niveis_acesso (id, nome, descricao) VALUES
${linhas(niveis, ["id", "nome", "descricao"])};

INSERT INTO permissoes (nivel_acesso_id, modulo, acao, permitido) VALUES
${linhas(permissoes, ["nivel_acesso_id", "modulo", "acao", "permitido"])};

-- dados da loja, mudam-se depois em configuracoes
INSERT INTO configuracoes_loja (id, nome, endereco, telefone, nif, slogan, metodos)
VALUES (1, 'Supermercado', '', '', '', '', 'dinheiro,cartao,multicaixa,transferencia');

-- conversa onde entram todas as contas
INSERT INTO conversas (nome, todos) VALUES ('Toda a loja', 1);
`
    fs.writeFileSync(ficheiro, texto)
    console.log(`esquema.sql feito: ${tabelas.length} tabelas e ${vistas.length} vistas`)
}

gerar()
    .catch(erro => {
        console.error("Erro: " + erro.message)
        process.exitCode = 1
    })
    .finally(() => conexao.end())
