const readline= require("readline")
const rl=readline.createInterface({
    input:process.stdin,
    output:process.stdout
    
})
 rl.question("qual é o seu nome:" , nome =>{
    console.log(nome)
    rl.close()

 })

let produtos=[]

rl.question("Digite o nome do produto: ", (nome) => {

    rl.question("Informe o ID do produto: ", (id) => {
        
        rl.question("Informe o preço do produto: ", (preco) => {
            rl.question("informe o estoque do produto:", estoque=>{
                    let produto = {
                        nome: nome,
                        id: Number(id),
                        preco: Number (preco),
                        estoque: Number (estoque)
                    };
                    if (nome !== "" && id > 0  && preco > 0 && estoque >=0 ){
                        console.log("nome valido");
                         produtos.push(produto)
                    } else {
                        console.log("dados invalidos")
                    }
                   
                   
                    console.log(produtos)
            })

        });

    });

});
