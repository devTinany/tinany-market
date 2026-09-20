const bcrypt = require("bcrypt")

const conexao= require("../database/conexao")

async function criarUsuario(nome,email,senha) {
    let senhaHash = await bcrypt.hash(senha, 10)
    let [resultado]= await conexao.promise().query(
        "insert into usuarios (nome,email,senha) values (?,?,?)", [nome,email,senhaHash]
    )

    return{
        id: resultado.insertId,
        nome:nome,
        email:email
    }
}
// buscando usuarios por email
async function buscarUsuarioPorEmail(email) {
    let [usuarios] = await conexao.promise().query(
        "select * from usuarios WHERE email = ?",
        [email]
    )

    if (usuarios.length === 0) {
        return null
    }
    return usuarios[0]
}

//listar usuarios
async function listarUsuarios(params) {
    let [usuarios]=await conexao.promise().query(
        "select id,nome,email, tipo from usuarios"
    )
    return usuarios
}
//login de usuario
async function loginUsuario(email,senha) {
    let usuario=await buscarUsuarioPorEmail(email)
    if (usuario===null){
        return null
    }
    let senhaCorreta= await bcrypt.compare(senha,usuario.senha)
    if(!senhaCorreta){
        return null
    }
    return{
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        tipo:usuario.tipo
    }
}

async function alterarUsuario(id,nome,email,senha,tipo){
    let senhaHash=await bcrypt.hash(senha,10)
    let [resultado]=await conexao.promise().query( "update usuarios set nome=?, email=?, senha=?, tipo =? where id= ?",
    [nome, email, senhaHash, tipo, id]
    )

    if (resultado.affectedRows===0){
        return null
    }
    return {
        id: id,
        nome: nome,
        email: email,
        tipo: tipo
    }

}

async function eliminarUsuario(id) {
    let [resultado] = await conexao.promise().query(
        "DELETE FROM usuarios WHERE id = ?",
        [id]
    )

    if (resultado.affectedRows === 0) {
        return null
    }

    return true
}
module.exports={
    criarUsuario,
    buscarUsuarioPorEmail,
    loginUsuario,
    listarUsuarios,
    alterarUsuario,
    eliminarUsuario
}