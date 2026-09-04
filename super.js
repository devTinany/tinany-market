const readline = require("readline")
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
})

const fs=require("fs")
const { escape } = require("querystring")

let produtos
try{
     produtos=JSON.parse(fs.readFileSync("dados/produtos.json", "utf8"))
}catch(erro){
    console.log("Erro a carregar os produtos")
    produtos=[]
}

function menu() {
    console.log("1- Cadastrar produto")
    console.log("2- Pesquisar")
    console.log("3- Listar produtos")
    console.log("4- Alterar produto")
    console.log("5- Apagar produto")
    console.log("6- Mostra produtos sem estoque")
    console.log("7- Sair do sistema")

    rl.question("Escolha uma opção: ", opcao => {
        opcao = opcao.trim()
        if (opcao === "1") {
            cadastrarProduto()
        } else if (opcao === "2") {
            menuPesquisa()
        } else if (opcao === "3"){
            listarProdutos()
        }else if(opcao==="4"){
            alterarProduto()
        }else if(opcao==="5"){
            apagarProduto()
        }else if(opcao==="6"){
            listarSemEstoque()
        }else if(opcao==="7"){
            console.log("saindo do SiStema...")
            rl.close
        }else{
            console.log("Opção inválida")
            menu()
        }
    })
}
//verificar se o id funciona
function verificarId(id) {
    let produtoExistente = produtos.find(produto => {
        return produto.id === Number(id)
    })
    return produtoExistente
}

//cadastrar produto
async function cadastrarProduto() {
    rl.question("Digite o nome do produto: ", async nome => {
        rl.question("Informe o preço do produto: ",async preco => {
            rl.question("Informe o estoque do produto: ",async estoque => {
                let produto = {
                    nome: nome,
                    preco: Number(preco),
                    estoque: Number(estoque)
                }

                if (nome !== "" && produto.preco > 0 && produto.estoque >=0){
                    console.log("Produto válido")
                   let resposta= await fetch("http://localhost:3000/produtos", {
                    method: "POST",
                    headers:{
                        "Content-Type":"application/json"
                    },
                    body:JSON.stringify(produto)
                   })
                   let dados= await resposta.json()
                    console.log(dados)

                    rl.question("Quer cadastrar outro produto (sim/nao): ",
                        resposta => { resposta = resposta.trim().toLowerCase()
                            if (resposta === "sim") {
                                cadastrarProduto()
                            } else {
                                console.log("Fim de cadastro")
                                menu()
                            }
                        }
                    )
                } else {
                    console.log("Dados inválidos")
                    menu()
                }
            })
        })
    })
}
//pesquisa de menu
function menuPesquisa() {
    rl.question("1- Pesquisar por nome | 2- Pesquisar por ID: ", opcao => {
        opcao = opcao.trim()
        if (opcao === "1") {
            pesquisaNome()
        } else if (opcao === "2") {
            pesquisaId()
        } else {
            console.log("Opção inválida")
            menuPesquisa()
        }
    })
}

//pesquisa por nome
async function pesquisaNome() {
    rl.question("Digite o nome do produto para pesquisar: ",async nome => {
        nome = nome.trim().toLowerCase()
        let resposta= await fetch("http://localhost:3000/produtos")
        let produtos= await resposta.json()
        let produtoExistente = produtos.find(produto => {
            return produto.nome.trim().toLowerCase() === nome
        })
        if (produtoExistente) {
            console.log("Produto encontrado:", produtoExistente)
        } else {
            console.log("Produto não existe")
        }
        menu()
    })
}
//pesquisar produto por id
async function pesquisaId() {
    rl.question("Digite o ID que deseja procurar: ", async id => {
        let idNumero = Number(id)
        let resposta= await fetch("http://localhost:3000/produtos")
        let produtos= await resposta.json()
        if (Number.isNaN(idNumero)) {
            console.log("ID inválido")
            menu()
        } else {
            let produtoExistente = produtos.find(produto => {
                return produto.id === idNumero
            })
            if (produtoExistente) {
                console.log("Produto encontrado:", produtoExistente)
            } else {
                console.log("Produto não existe")
            }

            menu()
        }
    })
}

//lista de produtos
async function listarProdutos() {
        let resposta= await fetch("http://localhost:3000/produtos")
        let produtos= await resposta.json()
        if(produtos.length===0){
            console.log("Nao existe produtos")
            menu()
        } else{
            produtos.forEach(produto => {
            console.log("Nome:",produto.nome,"| ID:",produto.id,"| Preço",produto.preco,"| Estoque:",produto.estoque)
        })
            menu()
    }
        
}

//alterar um produto
async function alterarProduto() {
    rl.question("Qual produto deseja alterar (informe o id do produto): ", async id => {
        let idNumero = Number(id)
        let resposta = await fetch("http://localhost:3000/produtos")
        let produtos = await resposta.json()
        let produtoExistente = produtos.find(produto => {
            return produto.id === idNumero
        })
        if (produtoExistente) {
            console.log("1- Nome")
            console.log("2- Preço")
            console.log("3- Estoque")
            rl.question("O que deseja alterar: ", opcao => {
                if (opcao === "1") {
                    rl.question("Digite o novo nome: ", async novoNome => {
                        novoNome = novoNome.trim()
                        if (novoNome !== "") {

                            let resposta = await fetch("http://localhost:3000/produtos/" + idNumero, {

                                method: "PUT",
                                headers: {

                                    "Content-Type": "application/json"
                                },

                                body: JSON.stringify({
                                    nome: novoNome,

                                    preco: produtoExistente.preco,

                                    estoque: produtoExistente.estoque

                                })

                            })

                            let dados = await resposta.json()

                            console.log(dados)
                            console.log("Nome alterado com sucesso")
                            menu()
                        } else {
                            console.log("Nome invalido")
                            menu()
                        }
                    })
                } else if (opcao === "2") {
                    rl.question("Digite o novo preço: ", async novoPreco => {
                        if (!Number.isNaN(Number(novoPreco)) && Number(novoPreco) > 0) {

                            let resposta = await fetch("http://localhost:3000/produtos/" + idNumero, {
                                method: "PUT",
                                headers: {
                                    "Content-Type": "application/json"
                                },
                                body: JSON.stringify({
                                    nome: produtoExistente.nome,
                                    preco: Number(novoPreco),
                                    estoque: produtoExistente.estoque
                                })
                            })
                            let dados = await resposta.json()
                            console.log(dados)
                            console.log("Preço alterado com sucesso")
                            menu()
                        } else {
                            console.log("Preço inválido")
                            menu()
                        }
                    })
                } else if (opcao === "3") {
                    rl.question("Digite o novo estoque: ", async novoEstoque => {
                        //tornando o estoque positivo
                        if (!Number.isNaN(Number(novoEstoque)) && Number(novoEstoque) >= 0) {

                            let resposta = await fetch("http://localhost:3000/produtos/" + idNumero, {
                                method: "PUT",
                                headers: {
                                    "Content-Type": "application/json"
                                },
                                body: JSON.stringify({
                                    nome: produtoExistente.nome,
                                    preco: produtoExistente.preco,
                                    estoque: Number(novoEstoque)

                                })
                            })
                            let dados = await resposta.json()
                            console.log(dados)
                            console.log("Estoque alterado com sucesso")
                            menu()
                        } else {
                            console.log("Estoque inválido")
                            menu()
                        }
                    })

                } else {
                    console.log("opcao invalida")
                    menu()
                }
            })
        } else {
            console.log("produto nao existe")
            menu()
        }
    })
}

//apagar um produto
async function apagarProduto(){
    rl.question("qual produto quer eliminar, digite o id desse produto:",async id=>{
        let idNumero=Number(id)
        let resposta= await fetch("http://localhost:3000/produtos")
        let produtos= await resposta.json()
        let produtoExistente=produtos.find(produto=>{
            return produto.id===idNumero
        })

        if (produtoExistente) {
            let respostaDELETE= await fetch("http://localhost:3000/produtos/"+ idNumero, {
                method: "DELETE"
            })   
          let dados= await respostaDELETE.json()
          console.log(dados)
            console.log("produto eliminado com sucesso", produtoExistente)
            menu()
        } else {

            console.log("Produto nao existe")
            menu()
}
    })
}

//mostrar produtos sem estoque
function listarSemEstoque() {
    let produtosSemEstoque = produtos.filter(produto => {
        return produto.estoque === 0
    })

    if (produtosSemEstoque.length === 0) {
        console.log("Nao existem produtos sem estoque")
        menu()
    } else {
        produtosSemEstoque.forEach(produto => {
            console.log(produto.nome, "|", produto.id, "|", produto.preco, "|", produto.estoque)
        })
        menu()
    }
}
menu()