const readline = require("readline")
const http = require("http")
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
})
let token = "Bearer TOKEN" 

function menu() {
console.log("1- Cadastrar produto")
console.log("2- Pesquisar")
console.log("3- Listar produtos")
console.log("4- Alterar produto")
console.log("5- Apagar produto")
console.log("6- Mostrar produtos sem estoque")
console.log("7- Sair do sistema")

rl.question("Escolha uma opção: ", opcao => {
    opcao = opcao.trim()
    if (opcao === "1"){
        cadastrarProduto()
    }else if (opcao === "2"){
        menuPesquisa()
    }else if (opcao === "3"){
        listarProdutos()
    }else if (opcao === "4"){
        alterarProduto()
    }else if (opcao === "5"){
        apagarProduto()
    }else if (opcao === "6"){
        listarSemEstoque()
    }else if (opcao === "7"){
        console.log("Saindo do sistema...")
        rl.close()
    }else{
        console.log("Opção inválida")
        menu()
    }
})
}

// cadastrar produto
// cadastrar produto
async function cadastrarProduto() {
    console.log("\n⏳ A carregar categorias e fornecedores...")
    
    try {
        // buscar listas para mostrar ao utilizador
        let resCat = await fetch("http://localhost:3000/categorias/lista", {
            headers: { "Authorization": "Bearer " + token }
        })
        let categorias = await resCat.json()

        let resForn = await fetch("http://localhost:3000/fornecedores/lista", {
            headers: { "Authorization": "Bearer " + token }
        })
        let fornecedores = await resForn.json()

        console.log(" CATEGORIAS DISPONÍVEIS:")
        categorias.forEach(c => console.log(`   [${c.id}] ${c.nome}`))

        console.log("FORNECEDORES DISPONÍVEIS:")
        fornecedores.forEach(f => console.log(`   [${f.id}] ${f.nome}`))

        // pedir os dados ao utilizador
        rl.question("Nome do produto: ", (nome) => {
            rl.question("Preço: ", (preco) => {
                rl.question("Estoque inicial: ", (estoque) => {
                    rl.question("Estoque mínimo (para alerta): ", (estoque_minimo) => {
                        rl.question("ID da Categoria (deixa em branco se não tiver): ", (cat_id) => {
                            rl.question("ID do Fornecedor (deixa em branco se não tiver): ", async (forn_id) => {

                                // montar o objeto
                                let produto = {
                                    nome: nome.trim(),
                                    preco: Number(preco),
                                    estoque: Number(estoque),
                                    estoque_minimo: Number(estoque_minimo) || 5, // 5 se vazio
                                    categoria_id: cat_id.trim() === "" ? null : Number(cat_id),
                                    fornecedor_id: forn_id.trim() === "" ? null : Number(forn_id)
                                }

                                // validação
                                if (produto.nome !== "" && produto.preco > 0 && produto.estoque >= 0) {
                                    try {
                                        console.log("A salvar no servidor...")
                                        
                                        let resposta = await fetch("http://localhost:3000/produtos", {
                                            method: "POST",
                                            headers: {
                                                "Content-Type": "application/json",
                                                "Authorization": "Bearer " + token 
                                            },
                                            body: JSON.stringify(produto)
                                        })
                                        
                                        let dados = await resposta.json()

                                        if (resposta.ok) {
                                            console.log("Produto cadastrado com sucesso!")
                                            console.log("ID:", dados.produto.id, "| Nome:", dados.produto.nome)
                                        } else {
                                            console.log(" Erro do servidor:", dados.mensagem)
                                        }
                                    } catch (erro) {
                                        console.log(" Erro de conexão:", erro.message)
                                    }
                                } else {
                                    console.log(" Dados inválidos! O nome não pode ser vazio, preço > 0 e estoque >= 0.")
                                }

                                // perguntar se quer continuar
                                rl.question("\nQuer cadastrar outro produto? (sim/nao): ", (resp) => {
                                    if (resp.trim().toLowerCase() === "sim") {
                                        cadastrarProduto()
                                    } else {
                                        console.log("Fim de cadastro.")
                                        menu()
                                    }
                                })

                            })
                        })
                    })
                })
            })
        })

    } catch (erro) {
        console.log("Erro ao carregar listas. Verifica se o servidor está ligado.")
        console.log("Detalhe:", erro.message)
        menu()
    }
}

// menu de pesquisa
function menuPesquisa() {
rl.question("1- Pesquisar por nome | 2- Pesquisar por ID: ", opcao => {
        opcao = opcao.trim()
        if (opcao === "1") {
            pesquisaNome()
        }else if (opcao === "2") {
            pesquisaId()
        }else{
            console.log("Opção inválida")
            menuPesquisa()
        }
    }
)}

// pesquisa por nome
async function pesquisaNome() {
rl.question("Digite o nome do produto para pesquisar: ", async nome => {
        nome = nome.trim().toLowerCase()
        try {
            let resposta = await fetch("http://localhost:3000/produtos")
            let produtos = await resposta.json()
            let produtoExistente = produtos.find(produto => {
                return produto.nome.trim().toLowerCase() === nome
            })

            if (produtoExistente) {
                console.log("Produto encontrado:", produtoExistente)
            }else {

                console.log("Produto não existe")
            }
            menu()
        }catch (erro) {
            console.log("Erro ao conectar com o servidor")
            menu()
        }
    }
)}

//pesquisa por id
async function pesquisaId() {
    rl.question("Digite o ID do produto para pesquisar: ", async id => {
        id = Number(id)
        try {
            let resposta = await fetch("http://localhost:3000/produtos")
            let produtos = await resposta.json()
            let produtoExistente = produtos.find(produto => {
                return produto.id === id
            })
            if (produtoExistente) {
                console.log("Produto encontrado:", produtoExistente)
            } else {
                console.log("Produto não existe")
            }

            menu()
        } catch (erro) {
            console.log("Erro:", erro)
            menu()
        }
    })
}
// listar produtos
async function listarProdutos() {
try {
    let resposta = await fetch("http://localhost:3000/produtos")
    let produtos = await resposta.json()
    if (produtos.length === 0) {
        console.log("Não existem produtos")
    } else {
        produtos.forEach(produto => {
            console.log("Nome:", produto.nome,"| ID:", produto.id,"| Preço:", produto.preco,"| Estoque:", produto.estoque)
        })
    }
    menu()
} catch (erro) {
    console.log("Erro:", erro)
    menu()
}
}

// alterar produto
async function alterarProduto() {
rl.question("Qual produto deseja alterar (informe o id): ", async id => {
        let idNumero = Number(id)
        if (Number.isNaN(idNumero)) {
            console.log("ID inválido")
            menu()
            return
        }
        try {
            let resposta = await fetch("http://localhost:3000/produtos")
            let produtos = await resposta.json()
            let produtoExistente = produtos.find(produto => {
                return produto.id === idNumero
            })
            if (!produtoExistente) {
                console.log("Produto não existe")
                menu()
                return
            }
            console.log("1- Nome")
            console.log("2- Preço")
            console.log("3- Estoque")
            rl.question("O que deseja alterar: ",opcao => {
                    if (opcao === "1") {
                      alterarNome(idNumero, produtoExistente)
                    } else if (opcao === "2") {
                        alterarPreco(idNumero, produtoExistente)
                    } else if (opcao === "3") {
                        alterarEstoque(idNumero, produtoExistente)
                    } else {
                        console.log("Opção inválida")
                        menu()
                    }
                }
            )

        }catch (erro) {
            console.log("Erro ao conectar com o servidor")
            menu()
        }
    }
)


}

// alterar nome
function alterarNome(idNumero, produtoExistente) {
rl.question("Digite o novo nome: ", async novoNome => {
    novoNome = novoNome.trim()

    if (novoNome === "") {
        console.log("Nome inválido")
        menu()
        return
    }

    await enviarAlteracao(idNumero,novoNome,produtoExistente.preco, produtoExistente.estoque )})
}

// alterar preço
function alterarPreco(idNumero, produtoExistente) {
rl.question("Digite o novo preço: ", async novoPreco => {
    novoPreco = Number(novoPreco)
    if (Number.isNaN(novoPreco) || novoPreco <= 0) {
        console.log("Preço inválido")
        menu()
        return
    }
    await enviarAlteracao(idNumero,produtoExistente.nome,novoPreco,produtoExistente.estoque )})
}

// alterar estoque
function alterarEstoque(idNumero, produtoExistente) {
rl.question("Digite o novo estoque: ", async novoEstoque => {
    novoEstoque = Number(novoEstoque)
    if (Number.isNaN(novoEstoque) || novoEstoque < 0) {
        console.log("Estoque inválido")
        menu()
        return
    }

    await enviarAlteracao(idNumero, produtoExistente.nome,produtoExistente.preco,novoEstoque )})
}

// enviar alteração para a API
async function enviarAlteracao(id,nome,preco,estoque) {
    try {
        let resposta = await fetch("http://localhost:3000/produtos/" + id,{
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                nome: nome,
                preco: preco,
                estoque: estoque
            })
        }
    )
    let dados = await resposta.json()
    console.log(dados)
    if (resposta.ok) {
        console.log("Produto alterado com sucesso")
    }
    menu()
    } catch (erro) {
        console.log("Erro ao conectar com o servidor")
        menu()
    }
}

// apagar produto
async function apagarProduto() {
    rl.question("Qual produto quer eliminar? Digite o ID: ", async id => {
        let idNumero = Number(id)
        if (Number.isNaN(idNumero)) {
            console.log("ID inválido")
            menu()
            return
        }

        try {
            let resposta = await fetch("http://localhost:3000/produtos")
            let produtos = await resposta.json()
            let produtoExistente = produtos.find(produto => {
                return produto.id === idNumero
            })

            if (!produtoExistente) {
                console.log("Produto não existe")
                menu()
                return
            }

            let respostaDELETE = await fetch("http://localhost:3000/produtos/" + idNumero,{
                    method: "DELETE"
                }
            )
            let dados = await respostaDELETE.json()
            console.log(dados)
            menu()
        } catch (erro) {
            console.log("Erro ao conectar com o servidor")
            menu()
        }
    }
)}

// mostrar produtos sem estoque
async function listarSemEstoque() {
try {
    let resposta = await fetch("http://localhost:3000/produtos")
    let produtos = await resposta.json()
    let produtosSemEstoque = produtos.filter(produto => {
        return produto.estoque === 0
    })

    if (produtosSemEstoque.length === 0) {
        console.log("Não existem produtos sem estoque")
    } else {
        produtosSemEstoque.forEach(produto => {
            console.log(produto.nome,"|", produto.id,"|",produto.preco,"|",produto.estoque)
        })
    }
    menu()
} catch (erro) {
    console.log("Erro ao conectar com o servidor")
    menu()
}}
menu()
