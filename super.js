const readline = require("readline")

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
})

const fs=require("fs")

let produtos
try{
     produtos=JSON.parse(fs.readFileSync("produtos.json", "utf8"))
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
function cadastrarProduto() {
    rl.question("Digite o nome do produto: ", nome => {
        rl.question("Informe o ID do produto: ", id => {
            let produtoExistente = verificarId(id)

            if (produtoExistente) {
                console.log("ID já existe")
                cadastrarProduto()
            } else {
                rl.question("Informe o preço do produto: ", preco => {
                    rl.question("Informe o estoque do produto: ", estoque => {
                        let produto = {
                            nome: nome,
                            id: Number(id),
                            preco: Number(preco),
                            estoque: Number(estoque)
                        }

                        if (nome !== "" && produto.id > 0 && produto.preco > 0 && produto.estoque >= 0) {
                            console.log("Produto válido")
                            produtos.push(produto)
                            //add os produtos no json
                            fs.writeFileSync("produtos.json", JSON.stringify(produtos, null, 2))
                            console.log(produtos)

                            rl.question("Quer cadastrar outro produto (sim/nao): ", resposta => {
                                resposta = resposta.trim().toLowerCase()

                                if (resposta === "sim") {
                                    cadastrarProduto()
                                } else {
                                    console.log("Fim de cadastro")
                                    menu()
                                }
                            })
                        } else {
                            console.log("Dados inválidos")
                            menu()
                        }
                    })
                })
            }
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
function pesquisaNome() {
    rl.question("Digite o nome do produto para pesquisar: ", nome => {
        nome = nome.trim().toLowerCase()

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
function pesquisaId() {
    rl.question("Digite o ID que deseja procurar: ", id => {
        let idNumero = Number(id)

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
function listarProdutos() {
    if (produtos.length===0){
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
function alterarProduto() {
    rl.question("Qual produto deseja alterar (informe o id do produto): ", id => {
        let idNumero = Number(id)
        let produtoExistente = produtos.find(produto => {
            return produto.id === idNumero
        })

        if (produtoExistente) {
            console.log("1- Nome")
            console.log("2- Preço")
            console.log("3- Estoque")

            rl.question("O que deseja alterar: ", opcao => {
                if (opcao === "1") {
                    rl.question("Digite o novo nome: ", novoNome => {
                        novoNome = novoNome.trim()

                        if (novoNome !== "") {
                            produtoExistente.nome = novoNome
                            fs.writeFileSync("produtos.json", JSON.stringify(produtos, null, 2))
                            console.log("Nome alterado com sucesso")
                            menu()
                        } else {
                            console.log("Nome invalido")
                            menu()
                        }
                    })
                } else if (opcao === "2") {
                    rl.question("Digite o novo preço: ", novoPreco => {
                        if (!Number.isNaN(Number(novoPreco)) && Number(novoPreco) > 0) {
                            produtoExistente.preco = Number(novoPreco)
                            fs.writeFileSync("produtos.json", JSON.stringify(produtos, null, 2))
                            console.log("Preço alterado com sucesso")
                            menu()
                        } else {
                            console.log("Preço inválido")
                            menu()
                        }
                    })
                } else if (opcao === "3") {
                    rl.question("Digite o novo estoque: ", novoEstoque => {
                        //tornando o estoque positivo
                        if (!Number.isNaN(Number(novoEstoque)) && Number(novoEstoque) >= 0) {
                            produtoExistente.estoque = Number(novoEstoque)
                            fs.writeFileSync("produtos.json", JSON.stringify(produtos, null, 2))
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
function apagarProduto(){
    rl.question("qual produto quer eliminar, digite o id desse produto:", id=>{
        let idNumero=Number(id)
        let produtoExistente=produtos.find(produto=>{
            return produto.id===idNumero
        })
        if (produtoExistente) {
           let indice=produtos.findIndex(produto =>{
            return produto.id===idNumero
           }) 
            produtos.splice(indice,1)
            fs.writeFileSync("produtos.json", JSON.stringify(produtos, null, 2))
            console.log("produto eliminado", produtoExistente)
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