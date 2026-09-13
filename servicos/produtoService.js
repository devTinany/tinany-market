const conexao=require("../database/conexao");

//carregar os produtos do arquivo JSON
async function carregarProdutos() {
    let [produtos]=await conexao.promise().query(
        "select * from produtos"
    )
    return produtos
}

//criar produtos
async function criarProduto(nome,preco,estoque){
    let [resultado]= await conexao.promise().query(
        "insert into produtos (nome,preco,estoque) values (?,?,?)",
        [nome,preco,estoque]
    )
   
    let produto={
        id: resultado.insertId,
        nome:nome,
        preco:preco,
        estoque:estoque
    }

    return produto
}

//alterar produto
async function alterarProduto(id, nome, preco, estoque) {
    let [resultados] = await conexao.promise().query(
        "UPDATE produtos SET nome = ?, preco = ?, estoque = ? WHERE id= ?",
        [nome, preco, estoque, id]
    )

    if (resultados.affectedRows === 0) {
        return null
    }

    let produto = {
        id: id,
        nome: nome,
        preco: preco,
        estoque: estoque
    }
    return produto
}

//eliminar produto
async function eliminarProduto(id) {
    let [resultado] = await conexao.promise().query(
        "delete from produtos where id= ?",
        [id]
    )

    if (resultado.affectedRows === 0) {
        return null
    }
    return true
}

//exportar as f(x) pra q outros arq possam ultiliza-las
module.exports={
    carregarProdutos,
    criarProduto,
    alterarProduto,
    eliminarProduto
}