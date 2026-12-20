const bcrypt = require("bcrypt");
const conexao = require("../database/conexao");

async function criarUsuario(nome, email, senha, tipo = "funcionario") {
    let senhaHash = await bcrypt.hash(senha, 10);
    let [resultado] = await conexao.query(
        `INSERT INTO usuarios (nome, email, senha, tipo, nivel_acesso_id)
         VALUES (?, ?, ?, ?, (SELECT id FROM niveis_acesso WHERE nome = ?))`,
        [nome, email, senhaHash, tipo, tipo === "admin" ? "admin" : "operador"]
    );
    return { id: resultado.insertId, nome, email, tipo };
}

async function listarUsuarios() {
    let [usuarios] = await conexao.query("SELECT id, nome, email, tipo FROM usuarios");
    return usuarios;
}

async function alterarUsuario(id, nome, email, senha, tipo) {
    // quem deixa de ser admin passa a operador
    let sql = `UPDATE usuarios SET nome = ?, email = ?, tipo = ?,
        nivel_acesso_id = CASE
            WHEN ? = 'admin' THEN (SELECT id FROM niveis_acesso WHERE nome = 'admin')
            WHEN nivel_acesso_id = (SELECT id FROM niveis_acesso WHERE nome = 'admin')
                THEN (SELECT id FROM niveis_acesso WHERE nome = 'operador')
            ELSE nivel_acesso_id END`;
    let params = [nome, email, tipo, tipo];

    // sem senha nova, fica a antiga
    if (senha) {
        sql += ", senha = ?";
        params.push(await bcrypt.hash(senha, 10));
    }

    let [resultado] = await conexao.query(sql + " WHERE id = ?", [...params, id]);
    if (resultado.affectedRows === 0) return null;
    return { id, nome, email, tipo };
}

async function eliminarUsuario(id) {
    let [resultado] = await conexao.query("DELETE FROM usuarios WHERE id = ?", [id]);
    return resultado.affectedRows > 0 ? true : null;
}

async function loginUsuario(email, senha) {
    const [rows] = await conexao.query("SELECT * FROM usuarios WHERE email = ?", [email]);
    const usuario = rows[0];

    if (!usuario || !usuario.senha) return null;

    const senhaCorreta = await bcrypt.compare(senha, usuario.senha);
    if (!senhaCorreta) return null;

    return { id: usuario.id, nome: usuario.nome, email: usuario.email, tipo: usuario.tipo };
}

module.exports = {
    criarUsuario,
    loginUsuario,
    listarUsuarios,
    alterarUsuario,
    eliminarUsuario
};