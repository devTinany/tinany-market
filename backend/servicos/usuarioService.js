const bcrypt = require("bcrypt");
const conexao = require("../database/conexao");

async function criarUsuario(nome, email, senha, tipo = "funcionario") {
    let senhaHash = await bcrypt.hash(senha, 10);
    let [resultado] = await conexao.query(
        "INSERT INTO usuarios (nome, email, senha, tipo) VALUES (?, ?, ?, ?)", 
        [nome, email, senhaHash, tipo]
    );
    return { id: resultado.insertId, nome, email, tipo };
}

async function listarUsuarios() {
    let [usuarios] = await conexao.query("SELECT id, nome, email, tipo FROM usuarios");
    return usuarios;
}

async function alterarUsuario(id, nome, email, senha, tipo) {
    let senhaHash = await bcrypt.hash(senha, 10);
    let [resultado] = await conexao.query(
        "UPDATE usuarios SET nome=?, email=?, senha=?, tipo=? WHERE id=?",
        [nome, email, senhaHash, tipo, id]
    );
    if (resultado.affectedRows === 0) return null;
    return { id, nome, email, tipo };
}

async function eliminarUsuario(id) {
    let [resultado] = await conexao.query("DELETE FROM usuarios WHERE id = ?", [id]);
    return resultado.affectedRows > 0;
}

async function loginUsuario(email, senha) {
    const [rows] = await conexao.query("SELECT * FROM usuarios WHERE email = ?", [email]);
    const usuario = rows[0];

    if (!usuario) return null;

    const senhaCorreta = await bcrypt.compare(senha, usuario.senha);
    if (!senhaCorreta) return null;

    return usuario;
}

module.exports = {
    criarUsuario,
    loginUsuario,
    listarUsuarios,
    alterarUsuario,
    eliminarUsuario
};