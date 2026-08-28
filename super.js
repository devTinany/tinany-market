const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

let produtos = [];

//menu
function menu() {
    console.log("1- Cadastrar produto");
    console.log("2- Pesquisar");
    console.log("3- Sair");
   

    rl.question("Escolha uma opção: ", opcao => {
        opcao = opcao.trim();

        if (opcao === "1") {
            cadastrarProduto();
        } else if (opcao === "2") {
            menuPesquisa();
        } else if (opcao === "3") {
            console.log("sair");
             rl.close()
        } else {
            console.log("opcao invalida");
            menu()
        }
    });
}

menu()

//verificar id exitente
function verificarId(id) {
    let produtoExistente = produtos.find((produto) => {
        return produto.id === Number(id);
    });

    return produtoExistente;
}

function cadastrarProduto() {
    rl.question("Digite o nome do produto: ", nome => {
        rl.question("Informe o ID do produto: ", (id) => {

            let produtoExistente = verificarId(id);

            if (produtoExistente) {
                console.log("Produto encontrado");
                cadastrarProduto()
            } else {
                
                rl.question("Informe o preço do produto: ", preco => {
                    rl.question("Informe o estoque do produto: ", (estoque) => {

                        let produto = {
                            nome: nome,
                            id: Number(id),
                            preco: Number(preco),
                            estoque: Number(estoque)
                        };

                        if (nome !== "" && produto.id > 0 && produto.preco > 0 && produto.estoque >= 0) {
                            console.log("Produto válido");

                            produtos.push(produto)

                            console.log(produtos)

                            //continuar cadastro
                            rl.question("Quer cadastrar outro produto (sim/nao): ", (resposta) => {

                                resposta=resposta.trim().toLocaleLowerCase()

                                if (resposta === "sim") {
                                    console.log("Vamos cadastrar outro")
                                    cadastrarProduto();
                                } else {
                                    console.log("Fim de cadastro")
                                    menu()
                                    
                                }

                            })

                        } else {
                            console.log("Dados inválidos")
                        }

                    });
                });

            }

        });
    });
}

//menuPesquisa
function menuPesquisa(){
    rl.question("1-pesquisar por nome: | 2-pesquisar por ID:" , opcao=>{
        opcao=opcao.trim()
        if(opcao==="1"){
            pesquisaNome()
        } else if (opcao==="2"){
            pesquisaId()
        } else{
            console.log("opcao invalida")
            menuPesquisa()
        }
    })
    
}

//pesquisaNome
function pesquisaNome(){
    rl.question("digite o nome do produto para pesquisar:", nome=>{
        nome= nome.trim().toLocaleLowerCase()
        let produtoExistente = produtos.find((produto) => {
            return produto.nome.trim().toLocaleLowerCase() === nome;
        });
        if(produtoExistente){
            console.log("produto encontrado", produtoExistente)
            menu()
        } else{
            console.log("Produto nao existe")
            menu()
        }
  
    })
}

//pesquisa por id
function pesquisaId() {
    rl.question("Digite o ID que deseja procurar: ", (id) => {

        let idNumero = Number(id);

        //verificar se é um numero valido
        if (Number.isNaN(idNumero)) {
            console.log("ID inválido");
            menu();
        } else {
            let produtoExistente = produtos.find((produto) => {
                return produto.id === idNumero;
            });

            if (produtoExistente) {
                console.log("Produto encontrado:", produtoExistente);
                menu();
            } else {
                console.log("Produto não existe");
                menu();
            }
        }
    });
}

