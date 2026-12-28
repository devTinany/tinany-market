// documentacao da api, vista em /docs
// o teste testes/documentacao.test.js falha se uma rota nova ficar de fora

const ref = (nome) => ({ $ref: `#/components/schemas/${nome}` })
const json = (schema) => ({ "application/json": { schema } })
const texto = (max) => ({ type: "string", ...(max && { maxLength: max }) })
const inteiro = { type: "integer" }
const numero = { type: "number" }
const sim = { type: "boolean" }
const lista = (items) => ({ type: "array", items })
const obj = (properties, required) => ({ type: "object", properties, ...(required && { required }) })

const id = { name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } }
const validadeId = { name: "validadeId", in: "path", required: true, schema: { type: "integer", minimum: 1 } }
const query = (name, schema, description) => ({ name, in: "query", schema, ...(description && { description }) })
const paginas = [query("pagina", { type: "integer", minimum: 1, default: 1 }), query("limite", { type: "integer", minimum: 1, maximum: 100, default: 10 })]

// cada erro com uma mensagem de exemplo verdadeira
const erro = (descricao, exemplo) => ({ description: descricao, content: { "application/json": { schema: ref("Erro"), example: { mensagem: exemplo } } } })
const respostas = {
    400: erro("Dados inválidos", "quantidade inválida"),
    401: erro("Sem sessão ou sessão terminada", "sessão inválida ou terminada"),
    403: erro("Sem permissão para esta ação", "não tens permissão para realizar esta ação"),
    404: erro("Não encontrado", "venda não encontrada"),
    409: erro("Conflito com o estado atual", "os preços mudaram, confirma o novo total"),
    422: erro("A chave do pedido já foi usada com outros dados", "esta chave já foi usada noutro pedido"),
    429: erro("Demasiadas tentativas, espera um pouco", "demasiadas tentativas, tenta daqui a 15 minutos")
}

// cabecalho dos pedidos que nao se podem repetir
const chave = {
    name: "Idempotency-Key", in: "header", required: false, schema: { type: "string", pattern: "^[A-Za-z0-9_-]{8,64}$", example: "c3f1a9e2-7b4d-4e0a-9f6b-2d8e5a1c7b30" },
    description: "Opcional. Uma chave única por operação. Se o pedido se repetir com a mesma chave (por exemplo, a internet falhou e o caixa carregou outra vez), devolve a primeira resposta com o cabeçalho `Idempotent-Replayed: true` e não grava nada de novo. A chave é de cada conta e vale 24 horas."
}

// monta uma rota: o que faz, quem pode, o que recebe e o que devolve
function rota(tag, resumo, o = {}) {
    let erros = [...(o.publica ? [] : [401]), ...(o.quem ? [403] : []), ...(o.idempotente ? [409, 422] : []), ...(o.erros || [])]
    let quem = o.quem ? `\n\n**Quem pode:** ${o.quem}` : ""
    return {
        tags: [tag],
        summary: resumo,
        ...((o.descricao || quem) && { description: (o.descricao || "") + quem }),
        ...(o.publica && { security: [] }),
        ...((o.parametros || o.id || o.idempotente) && { parameters: [...(o.id ? [id] : []), ...(o.parametros || []), ...(o.idempotente ? [chave] : [])] }),
        ...(o.corpo && { requestBody: { required: true, content: o.binario ? o.corpo : json(o.corpo) } }),
        responses: {
            [o.codigo || 200]: { description: o.devolve || (o.codigo === 201 ? "Criado" : "Feito"), ...(o.resposta && { content: json(o.resposta) }) },
            ...Object.fromEntries([...new Set(erros)].sort().map(c => [c, respostas[c]]))
        }
    }
}

const admin = "administrador"
const pode = (modulo, acao) => `quem tem a permissão \`${modulo} / ${acao}\``
const imagem = { "image/jpeg": { schema: { type: "string", format: "binary" } }, "image/png": { schema: { type: "string", format: "binary" } }, "image/webp": { schema: { type: "string", format: "binary" } } }

const schemas = {
    Erro: obj({ mensagem: { type: "string", example: "não tens permissão para realizar esta ação" } }),
    Mensagem: obj({ mensagem: { type: "string" } }),
    Usuario: obj({ id: inteiro, nome: texto(), email: texto(), tipo: { type: "string", example: "admin" }, imagem: { type: "string", nullable: true }, preferencias: { type: "object" } }),
    Produto: obj({
        id: inteiro, nome: texto(150), codigo_barras: { type: "string", nullable: true, example: "5601234567890" },
        preco: { type: "number", example: 1500 }, preco_custo: { type: "number", nullable: true, description: "só aparece ao administrador" },
        iva: { type: "integer", enum: [14, 7, 5, 0], nullable: true }, estoque: inteiro, estoque_minimo: inteiro,
        categoria_id: { type: "integer", nullable: true }, fornecedor_id: { type: "integer", nullable: true }, imagem: { type: "string", nullable: true }
    }),
    ProdutoNovo: obj({
        nome: texto(150), codigo_barras: { type: "string", pattern: "^[A-Za-z0-9-]{4,30}$" }, preco: { type: "number", exclusiveMinimum: 0 },
        preco_custo: { type: "number", nullable: true }, iva: { type: "integer", enum: [14, 7, 5, 0], nullable: true },
        estoque: { type: "integer", minimum: 0 }, estoque_minimo: { type: "integer", minimum: 0 },
        categoria_id: { type: "integer", nullable: true }, fornecedor_id: { type: "integer", nullable: true },
        validade: { type: "string", format: "date", description: "só ao criar: quando acaba o prazo deste stock" }
    }, ["nome", "preco", "estoque"]),
    Validade: obj({
        id: inteiro, produto_id: inteiro, validade: { type: "string", format: "date" }, quantidade: { type: "integer", description: "quantas entraram com esta data" },
        restam: { type: "integer", description: "quantas ainda devem estar na loja" }, dias: { type: "integer", example: 3, description: "dias que faltam; abaixo de zero já passou" }
    }),
    LinhaImportar: obj({
        nome: texto(150), codigo_barras: { type: "string", pattern: "^[A-Za-z0-9-]{4,30}$" }, preco: { type: "number", exclusiveMinimum: 0 }, preco_custo: numero,
        iva: { type: "integer", enum: [14, 7, 5, 0] }, estoque: { type: "integer", minimum: 0, description: "só conta para os produtos novos" }, estoque_minimo: { type: "integer", minimum: 0 },
        categoria: texto(100), fornecedor: texto(150)
    }, ["nome", "preco"]),
    Carrinho: obj({
        itens: lista(obj({ produto_id: inteiro, nome: texto(), quantidade: inteiro, preco_unitario: numero, subtotal: numero })),
        desconto: numero, total: numero
    }),
    Venda: obj({
        id: inteiro, numero_venda: { type: "string", example: "VND-20261222-0001" }, usuario_id: inteiro, cliente_id: { type: "integer", nullable: true },
        total: numero, desconto: numero, total_iva: numero, status: { type: "string", enum: ["pendente", "paga", "cancelada"] }, data_venda: { type: "string", format: "date-time" }
    }),
    Pagamento: obj({ metodo: { type: "string", enum: ["dinheiro", "cartao", "multicaixa", "transferencia"] }, valor_pago: { type: "number", exclusiveMinimum: 0 } }, ["metodo", "valor_pago"]),
    Cliente: obj({ id: inteiro, nome: texto(150), telefone: texto(20), email: texto(100), endereco: texto(255), nif: texto(20), pontos: inteiro, total_compras: numero }),
    ClienteNovo: obj({ nome: texto(150), telefone: texto(20), email: texto(100), endereco: texto(255), nif: texto(20) }, ["nome"]),
    Caixa: obj({ id: inteiro, usuario_id: inteiro, data_abertura: { type: "string", format: "date-time" }, data_fechamento: { type: "string", format: "date-time", nullable: true }, valor_inicial: numero, valor_final: { type: "number", nullable: true }, status: { type: "string", enum: ["aberto", "fechado"] } }),
    Promocao: obj({
        nome: texto(100), descricao: texto(500), tipo: { type: "string", enum: ["percentual", "fixo", "quantidade", "valor_minimo"] },
        data_inicio: { type: "string", format: "date" }, data_fim: { type: "string", format: "date" },
        valor_desconto: { type: "number", description: "para percentual, fixo e valor_minimo" },
        quantidade_minima: { type: "integer", description: "só para o tipo quantidade" },
        valor_minimo_compra: { type: "number", description: "só para o tipo valor_minimo" },
        produto_id: { type: "integer", description: "um produto ou uma categoria, nunca os dois" }, categoria_id: inteiro
    }, ["nome", "tipo", "data_inicio", "data_fim"]),
    NomeDescricao: obj({ nome: texto(100), descricao: texto() }, ["nome"]),
    Fornecedor: obj({ nome: texto(150), contacto: texto(), email: texto() }, ["nome"]),
    Auditoria: obj({
        id: inteiro, usuario_id: { type: "integer", nullable: true }, usuario_nome: { type: "string", nullable: true, example: "Ana Costa" },
        acao: { type: "string", example: "editar" }, tabela: { type: "string", example: "produtos" }, registo_id: { type: "integer", nullable: true, example: 12 },
        antes: { type: "object", nullable: true, example: { preco: "1500.00" } }, depois: { type: "object", nullable: true, example: { preco: "1350.00" } },
        motivo: { type: "string", nullable: true }, ip: { type: "string", nullable: true }, criado_em: { type: "string", format: "date-time" }
    }),
    Previsao: obj({
        id: inteiro, nome: { type: "string", example: "Leite 1L" }, categoria: { type: "string", nullable: true }, estoque: { type: "integer", example: 12 }, estoque_minimo: inteiro,
        media_diaria: { type: "number", example: 3.2, description: "unidades vendidas por dia" },
        dias_restantes: { type: "number", nullable: true, example: 3.8 }, acaba_em: { type: "string", format: "date", nullable: true },
        sugestao: { type: "integer", example: 39, description: "unidades a comprar" }, custo_sugestao: { type: "number", description: "só para o administrador" },
        tendencia: { type: "string", enum: ["a subir", "estável", "a descer", "sem vendas"] }, confianca: { type: "string", enum: ["alta", "média", "baixa"] }, comprar: sim
    }),
    Paginado: obj({ total: inteiro, pagina: inteiro, limite: inteiro, totalPaginas: inteiro })
}

const paths = {
    // entrada
    "/login": { post: rota("Entrada", "Entrar no sistema", {
        publica: true, descricao: "Devolve um token que vale 1 hora. Depois de 5 tentativas erradas a conta fica travada uns minutos.",
        corpo: obj({ email: { type: "string", example: "visitante@tinany.test" }, senha: { type: "string", example: "visitante2026" } }, ["email", "senha"]),
        resposta: obj({ usuario: ref("Usuario"), token: { type: "string" } }), erros: [400, 403, 429]
    }) },
    "/logout": { post: rota("Entrada", "Sair e terminar esta sessão", { devolve: "Sessão terminada; o token deixa de servir" }) },
    "/recuperar-senha": { post: rota("Entrada", "Pedir por email um código de 6 números para mudar a senha", {
        publica: true, descricao: "Responde sempre da mesma forma, exista ou não a conta, para não revelar quais emails estão registados. Dá 503 se o envio de emails não estiver ligado.",
        corpo: obj({ email: texto() }, ["email"]), erros: [400, 429]
    }) },
    "/confirmar-codigo": { post: rota("Entrada", "Trocar o código recebido por email por uma chave", {
        publica: true, descricao: "O código vale 10 minutos e aceita 5 tentativas. A chave devolvida usa-se em /nova-senha.",
        corpo: obj({ email: texto(), codigo: texto(6) }, ["email", "codigo"]), resposta: obj({ chave: texto() }), erros: [400, 429]
    }) },
    "/nova-senha": { post: rota("Entrada", "Mudar a senha com a chave de /confirmar-codigo", {
        publica: true, corpo: obj({ codigo: texto(), senha: { type: "string", minLength: 8, maxLength: 72 } }, ["codigo", "senha"]), erros: [400]
    }) },

    // acessos
    "/minhas-permissoes": { get: rota("Acessos", "O que a conta atual pode fazer", { resposta: lista(obj({ modulo: texto(), acao: texto(), permitido: sim })) }) },
    "/niveis-acesso": { get: rota("Acessos", "Listar os níveis de acesso (admin, gerente, caixa, operador)") },
    "/niveis-acesso/{id}/permissoes": { get: rota("Acessos", "Permissões de um nível", { id: true, quem: admin }) },
    "/permissoes": { put: rota("Acessos", "Ligar ou desligar uma permissão de um nível", {
        quem: admin, corpo: obj({ nivel_acesso_id: inteiro, modulo: texto(), acao: texto(), permitido: sim }, ["nivel_acesso_id", "modulo", "acao", "permitido"]), erros: [400]
    }) },
    "/logs": { get: rota("Acessos", "Registo de atividade (quem fez o quê e quando)", {
        quem: admin, parametros: [query("usuario_id", inteiro), query("modulo", texto()), query("data_inicio", { type: "string", format: "date" }), query("data_fim", { type: "string", format: "date" }), query("limite", { type: "integer", default: 100 })]
    }) },

    // utilizadores e perfil
    "/usuarios": {
        get: rota("Utilizadores", "Listar as contas", { quem: admin }),
        post: rota("Utilizadores", "Criar uma conta", { quem: admin, codigo: 201, corpo: obj({ nome: texto(100), email: texto(), senha: { type: "string", minLength: 8, maxLength: 72 }, nivel_acesso_id: inteiro }, ["nome", "email", "senha", "nivel_acesso_id"]), erros: [400, 409] })
    },
    "/usuarios/{id}": {
        put: rota("Utilizadores", "Mudar uma conta ou bloqueá-la", { id: true, quem: admin, descricao: "A senha é opcional na edição.", corpo: obj({ nome: texto(100), email: texto(), senha: texto(72), nivel_acesso_id: inteiro, bloqueado: sim }, ["nome", "email", "nivel_acesso_id", "bloqueado"]), erros: [400, 404, 409] }),
        delete: rota("Utilizadores", "Apagar uma conta", { id: true, quem: admin, erros: [404, 409] })
    },
    "/perfil": {
        get: rota("Perfil", "Ver o meu perfil"),
        put: rota("Perfil", "Mudar o meu perfil", { descricao: "Para mudar o email é preciso mandar a senha atual.", corpo: obj({ nome: texto(100), email: texto(), telefone: texto(20), data_nascimento: { type: "string", format: "date" }, genero: { type: "string", enum: ["masculino", "feminino"] }, localizacao: texto(150), codigo_postal: texto(20), senha_atual: texto() }, ["nome", "email"]), erros: [400, 409] })
    },
    "/perfil/imagem": {
        put: rota("Perfil", "Pôr a minha foto (até 2 MB)", { binario: true, corpo: imagem, resposta: obj({ imagem: texto() }), erros: [400] }),
        delete: rota("Perfil", "Tirar a minha foto")
    },
    "/perfil/preferencias": { put: rota("Perfil", "Guardar preferências (tema, idioma e outras)", { corpo: { type: "object" }, erros: [400] }) },
    "/perfil/senha": { put: rota("Perfil", "Mudar a minha senha", { descricao: "Termina as outras sessões abertas.", corpo: obj({ atual: texto(), nova: { type: "string", minLength: 8, maxLength: 72 } }, ["atual", "nova"]), erros: [400] }) },
    "/perfil/sessoes": {
        get: rota("Perfil", "Ver onde tenho sessões abertas"),
        delete: rota("Perfil", "Terminar todas as outras sessões")
    },

    // loja
    "/loja": {
        get: rota("Loja", "Dados da loja (nome, NIF, métodos de pagamento, IVA)"),
        put: rota("Loja", "Mudar os dados da loja", { quem: admin, corpo: obj({ nome: texto(100), endereco: texto(150), telefone: texto(30), nif: texto(20), slogan: texto(100), suporte: texto(30), metodos: lista({ type: "string", enum: ["dinheiro", "cartao", "multicaixa", "transferencia"] }), iva_ligado: sim, iva: { type: "integer", enum: [14, 7, 5, 0] }, papel: { type: "integer", enum: [80, 58], description: "largura do papel do recibo em mm" }, imprimir_sozinho: sim }, ["nome", "metodos"]), erros: [400] })
    },

    // produtos
    "/produtos": {
        get: rota("Produtos", "Listar todos os produtos", { resposta: lista(ref("Produto")) }),
        post: rota("Produtos", "Criar um produto", { quem: admin, codigo: 201, corpo: ref("ProdutoNovo"), erros: [400, 409] })
    },
    "/produtos/{id}": {
        put: rota("Produtos", "Mudar um produto", { id: true, quem: admin, corpo: ref("ProdutoNovo"), erros: [400, 404, 409] }),
        delete: rota("Produtos", "Apagar um produto", { id: true, quem: admin, descricao: "Não deixa apagar um produto que já foi vendido.", erros: [404, 409] })
    },
    "/produtos/pesquisar": { get: rota("Produtos", "Pesquisar com filtros e páginas", { parametros: [query("nome", texto()), query("categoria_id", inteiro), ...paginas], resposta: { allOf: [ref("Paginado"), obj({ produtos: lista(ref("Produto")) })] } }) },
    "/produtos/previsao": { get: rota("Stock", "Previsão: quando acaba cada produto e quanto comprar", {
        descricao: [
            "Olha para as vendas dos últimos 28 dias (sem as canceladas), com mais peso na última semana (60%), e calcula a média de unidades por dia.",
            "Daí tira os dias que faltam até o stock acabar, a data, e quanto comprar para aguentar os dias de `cobertura` e ainda ficar com o stock mínimo.",
            "A `confianca` é baixa com menos de 4 dias de vendas e alta com 10 ou mais. O custo da compra sugerida só aparece ao administrador."
        ].join("\n\n"),
        parametros: [query("cobertura", { type: "integer", minimum: 1, maximum: 90, default: 14 }, "para quantos dias se quer ter stock"), query("so", { type: "string", enum: ["comprar"] }, "só os que acabam antes de passarem os dias de cobertura")],
        resposta: obj({ janela_dias: inteiro, cobertura_dias: inteiro, gerado_em: { type: "string", format: "date-time" }, produtos: lista(ref("Previsao")) }), erros: [400]
    }) },
    "/produtos/sem-estoque": { get: rota("Produtos", "Produtos esgotados", { resposta: lista(ref("Produto")) }) },
    "/produtos/estoque-baixo": { get: rota("Produtos", "Produtos abaixo do stock mínimo", { resposta: lista(ref("Produto")) }) },
    "/produtos/importar": { post: rota("Produtos", "Criar e mudar muitos produtos de uma vez (Excel)", {
        quem: admin,
        descricao: "Cada linha procura o produto pelo código de barras e, sem ele, pelo nome. Se existir muda, se não existir cria, e as categorias e fornecedores que faltarem são criados. O stock dos produtos que já existem não muda. Com `experimentar` a verdadeiro só diz o que ia acontecer. Uma linha errada não impede as outras.",
        corpo: obj({ experimentar: sim, produtos: { ...lista(ref("LinhaImportar")), minItems: 1, maxItems: 200 } }, ["produtos"]),
        resposta: obj({ linhas: lista(obj({ estado: { type: "string", enum: ["novo", "mudar", "igual", "erro"] }, mensagem: texto() })) }), erros: [400]
    }) },
    "/produtos/validades": { get: rota("Validades", "O que passa do prazo nos próximos dias, ou já passou", {
        descricao: "Parte-se do princípio de que se vende primeiro o que acaba mais cedo.",
        parametros: [query("dias", { type: "integer", minimum: 0, maximum: 365, default: 7 })], resposta: lista(ref("Validade")), erros: [400]
    }) },
    "/produtos/{id}/validades": {
        get: rota("Validades", "Validades de um produto", { id: true, resposta: lista(ref("Validade")), erros: [400, 404] }),
        post: rota("Validades", "Pôr a data em unidades que já estão na loja", { id: true, quem: admin, codigo: 201, corpo: obj({ quantidade: { type: "integer", minimum: 1 }, validade: { type: "string", format: "date" } }, ["quantidade", "validade"]), erros: [400, 404] })
    },
    "/produtos/{id}/validades/{validadeId}": { delete: rota("Validades", "Apagar a data, sem mexer no stock", { id: true, quem: admin, parametros: [validadeId], erros: [400, 404] }) },
    "/produtos/{id}/validades/{validadeId}/retirar": { post: rota("Validades", "Tirar do stock o que passou do prazo", { id: true, quem: admin, parametros: [validadeId], resposta: obj({ retiradas: inteiro, estoque: inteiro }), erros: [400, 404] }) },
    "/produtos/{id}/estoque-minimo": { put: rota("Produtos", "Mudar o stock mínimo", { id: true, quem: admin, corpo: obj({ estoqueMinimo: { type: "integer", minimum: 0 } }, ["estoqueMinimo"]), erros: [400, 404] }) },
    "/produtos/{id}/entrada": { post: rota("Stock", "Entrada de stock (chegou mercadoria)", { id: true, quem: admin, corpo: obj({ quantidade: { type: "integer", minimum: 1 }, motivo: texto(), validade: { type: "string", format: "date" } }, ["quantidade"]), erros: [400, 404] }) },
    "/produtos/{id}/saida": { post: rota("Stock", "Saída de stock (quebra, validade)", { id: true, quem: admin, corpo: obj({ quantidade: { type: "integer", minimum: 1 }, motivo: texto() }, ["quantidade"]), erros: [400, 404] }) },
    "/produtos/{id}/ajuste": { post: rota("Stock", "Acertar o stock depois de contar", { id: true, quem: admin, corpo: obj({ quantidadeFinal: { type: "integer", minimum: 0 }, motivo: texto() }, ["quantidadeFinal"]), erros: [400, 404] }) },
    "/produtos/{id}/historico": { get: rota("Stock", "Movimentos de stock de um produto", { id: true }) },
    "/produtos/{id}/imagem": {
        put: rota("Produtos", "Pôr a imagem do produto (até 2 MB)", { id: true, quem: admin, binario: true, corpo: imagem, erros: [400, 404] }),
        delete: rota("Produtos", "Tirar a imagem do produto", { id: true, quem: admin, erros: [404] })
    },
    "/estoque/historico": { get: rota("Stock", "Todos os movimentos de stock", { quem: admin }) },

    // categorias e fornecedores
    "/categorias": {
        get: rota("Categorias", "Listar categorias com o número de produtos"),
        post: rota("Categorias", "Criar uma categoria", { quem: admin, codigo: 201, corpo: ref("NomeDescricao"), erros: [400, 409] })
    },
    "/categorias/lista": { get: rota("Categorias", "Lista curta para escolher numa caixa") },
    "/categorias/{id}": {
        put: rota("Categorias", "Mudar uma categoria", { id: true, quem: admin, corpo: ref("NomeDescricao"), erros: [400, 404, 409] }),
        delete: rota("Categorias", "Apagar uma categoria", { id: true, quem: admin, erros: [404] })
    },
    "/categorias/{id}/imagem": {
        put: rota("Categorias", "Pôr a imagem da categoria (até 2 MB)", { id: true, quem: admin, binario: true, corpo: imagem, erros: [400, 404] }),
        delete: rota("Categorias", "Tirar a imagem da categoria", { id: true, quem: admin, erros: [404] })
    },
    "/fornecedores": {
        get: rota("Fornecedores", "Listar fornecedores"),
        post: rota("Fornecedores", "Criar um fornecedor", { quem: admin, codigo: 201, corpo: ref("Fornecedor"), erros: [400] })
    },
    "/fornecedores/lista": { get: rota("Fornecedores", "Lista curta para escolher numa caixa") },
    "/fornecedores/{id}": {
        put: rota("Fornecedores", "Mudar um fornecedor", { id: true, quem: admin, corpo: ref("Fornecedor"), erros: [400, 404] }),
        delete: rota("Fornecedores", "Apagar um fornecedor", { id: true, quem: admin, erros: [404] })
    },

    // clientes
    "/clientes": {
        get: rota("Clientes", "Listar clientes", { quem: pode("clientes", "ver"), resposta: lista(ref("Cliente")) }),
        post: rota("Clientes", "Criar um cliente", { quem: pode("clientes", "criar"), codigo: 201, corpo: ref("ClienteNovo"), erros: [400] })
    },
    "/clientes/pesquisar": { get: rota("Clientes", "Pesquisar por nome, telefone ou NIF", { quem: pode("clientes", "ver"), parametros: [query("termo", texto()), ...paginas] }) },
    "/clientes/{id}": {
        get: rota("Clientes", "Ver um cliente", { id: true, quem: pode("clientes", "ver"), resposta: ref("Cliente"), erros: [400, 404] }),
        put: rota("Clientes", "Mudar um cliente", { id: true, quem: pode("clientes", "editar"), corpo: ref("ClienteNovo"), erros: [400, 404] }),
        delete: rota("Clientes", "Apagar um cliente", { id: true, quem: pode("clientes", "eliminar"), erros: [400, 404] })
    },
    "/clientes/{id}/historico": { get: rota("Clientes", "Compras de um cliente", { id: true, quem: pode("clientes", "ver"), erros: [400, 404] }) },

    // carrinho
    "/carrinho": { get: rota("Carrinho", "Ver o carrinho (os preços são atualizados)", { resposta: ref("Carrinho") }) },
    "/carrinho/adicionar": { post: rota("Carrinho", "Pôr um produto no carrinho", {
        descricao: "Pelo id ou pelo código de barras lido no leitor. Não deixa passar do stock que existe.",
        corpo: obj({ produto_id: inteiro, codigo_barras: texto(30), quantidade: { type: "integer", minimum: 1, default: 1 } }), erros: [400, 404]
    }) },
    "/carrinho/atualizar": { put: rota("Carrinho", "Mudar a quantidade de um produto", { corpo: obj({ produto_id: inteiro, quantidade: { type: "integer", minimum: 1 } }, ["produto_id", "quantidade"]), erros: [400, 404] }) },
    "/carrinho/remover/{produtoId}": { delete: rota("Carrinho", "Tirar um produto do carrinho", { parametros: [{ name: "produtoId", in: "path", required: true, schema: inteiro }], erros: [400, 404] }) },
    "/carrinho/limpar": { delete: rota("Carrinho", "Esvaziar o carrinho") },
    "/carrinho/desconto": { post: rota("Carrinho", "Dar um desconto à venda", { quem: admin, corpo: obj({ desconto: { type: "number", minimum: 0 } }, ["desconto"]), erros: [400] }) },

    // vendas
    "/vendas/finalizar": { post: rota("Vendas", "Fechar a venda com o que está no carrinho", { idempotente: true,
        quem: pode("vendas", "criar"), codigo: 201,
        descricao: "Tudo numa transação: grava a venda e os itens e tira do stock. Se faltar stock a meio, nada fica gravado. O `total` é o que a pessoa viu no ecrã; se os preços mudaram entretanto devolve 409.",
        corpo: obj({ cliente_id: { type: "integer", nullable: true, example: null }, total: { type: "number", example: 6100 } }),
        resposta: obj({ mensagem: texto(), venda: obj({ venda_id: inteiro, numero_venda: texto(), total: numero }) }), erros: [400, 409]
    }) },
    "/vendas": { get: rota("Vendas", "Listar vendas com filtros", {
        quem: pode("vendas", "ver"),
        parametros: [query("status", { type: "string", enum: ["pendente", "paga", "cancelada"] }), query("pesquisa", texto()), query("inicio", { type: "string", format: "date" }), query("fim", { type: "string", format: "date" }), query("cliente_id", inteiro), ...paginas],
        erros: [400]
    }) },
    "/vendas/{id}": { get: rota("Vendas", "Ver uma venda com os itens", { id: true, quem: pode("vendas", "ver"), resposta: ref("Venda"), erros: [400, 404] }) },
    "/vendas/{id}/pagar": { post: rota("Vendas", "Pagar uma venda (pode juntar vários métodos)", { idempotente: true,
        id: true, quem: pode("vendas", "criar"), descricao: "Em dinheiro calcula o troco.",
        corpo: obj({ pagamentos: { ...lista(ref("Pagamento")), minItems: 1, maxItems: 10 } }, ["pagamentos"]), erros: [400, 404, 409]
    }) },
    "/vendas/{id}/cancelar": { post: rota("Vendas", "Cancelar uma venda e devolver o stock", { id: true, quem: pode("vendas", "cancelar"), corpo: obj({ motivo: texto() }, ["motivo"]), erros: [400, 404, 409] }) },
    "/vendas/{id}/devolver": { post: rota("Vendas", "Devolver só alguns produtos de uma venda paga", { idempotente: true,
        id: true, quem: pode("vendas", "cancelar"),
        descricao: "A venda fica só com o que o cliente levou. Devolve-se o que foi pago por esses produtos, já com os descontos; o dinheiro sai do caixa aberto de quem faz a devolução. Com `volta_ao_stock` a falso o produto não volta à prateleira (estragado, por exemplo). Para devolver tudo, cancela-se a venda.",
        corpo: obj({ itens: lista(obj({ item_id: inteiro, quantidade: { type: "integer", minimum: 1 } }, ["item_id", "quantidade"])), motivo: texto(255), volta_ao_stock: { ...sim, default: true } }, ["itens", "motivo"]),
        resposta: obj({ mensagem: texto(), resultado: obj({ venda_id: inteiro, numero_venda: texto(), valor: { type: "number", description: "o que se devolve ao cliente" }, dinheiro: { type: "number", description: "a parte que sai do caixa" }, total: numero }) }), erros: [400, 404]
    }) },
    "/vendas/sem-rede": { post: rota("Vendas", "Guardar uma venda feita sem internet", {
        quem: pode("vendas", "criar"), codigo: 201,
        descricao: "A venda já foi paga no aparelho, por isso não se recusa por falta de stock: o stock fica a zero e a resposta diz o que faltou. O preço tem de ser o atual ou um que o produto teve nos últimos dias. A `chave` fica guardada para sempre: se a venda chegar outra vez, devolve a que já existe com 200.",
        corpo: obj({
            chave: { type: "string", pattern: "^[A-Za-z0-9_-]{16,64}$" }, chave_finalizar: { type: "string", nullable: true, description: "a chave do pedido de fechar a venda que ficou sem resposta, se houve" },
            feita_em: { type: "string", format: "date-time" }, cliente_id: { type: "integer", nullable: true },
            itens: { ...lista(obj({ produto_id: inteiro, quantidade: { type: "integer", minimum: 1 }, preco_unitario: numero }, ["produto_id", "quantidade", "preco_unitario"])), minItems: 1, maxItems: 200 },
            pagamentos: { ...lista(ref("Pagamento")), minItems: 1, maxItems: 10 }
        }, ["chave", "feita_em", "itens", "pagamentos"]),
        resposta: obj({ mensagem: texto(), venda: obj({ venda_id: inteiro, numero_venda: texto(), total: numero, faltas: lista(obj({ nome: texto(), faltaram: inteiro })) }) }), erros: [400, 409]
    }) },
    "/vendas/{id}/pagamentos": { get: rota("Vendas", "Pagamentos de uma venda", { id: true, quem: pode("vendas", "ver"), erros: [400] }) },
    "/vendas/{id}/recibo": { get: rota("Vendas", "Recibo em texto", { id: true, quem: pode("vendas", "ver"), erros: [400, 404] }) },
    "/vendas/{id}/recibo/pdf": { get: rota("Vendas", "Recibo em PDF", { id: true, quem: pode("vendas", "ver"), devolve: "Ficheiro PDF", erros: [400, 404] }) },

    // encomendas
    "/encomendas": {
        get: rota("Encomendas", "Listar encomendas", { quem: pode("vendas", "ver"), parametros: [query("estado", texto()), query("pesquisa", texto()), query("cliente_id", inteiro), ...paginas] }),
        post: rota("Encomendas", "Criar uma encomenda com o que está no carrinho", { idempotente: true, quem: pode("vendas", "criar"), codigo: 201, corpo: obj({ cliente_id: inteiro, total: numero, observacoes: texto(), data_previsao: { type: "string", format: "date" } }, ["cliente_id"]), erros: [400, 409] })
    },
    "/encomendas/{id}": { get: rota("Encomendas", "Ver uma encomenda", { id: true, quem: pode("vendas", "ver"), erros: [400, 404] }) },
    "/encomendas/{id}/estado": { put: rota("Encomendas", "Mudar o estado de uma encomenda", { id: true, quem: pode("vendas", "criar"), corpo: obj({ estado: texto(), observacoes: texto() }, ["estado"]), erros: [400, 404, 409] }) },
    "/encomendas/{id}/entregar": { post: rota("Encomendas", "Entregar: a encomenda passa a venda", { id: true, quem: pode("vendas", "criar"), erros: [400, 404, 409] }) },

    // caixa
    "/caixa/abrir": { post: rota("Caixa", "Abrir o caixa", { quem: pode("caixa", "abrir"), codigo: 201, corpo: obj({ valor_inicial: { type: "number", minimum: 0, default: 0 }, observacoes: texto() }), erros: [400, 409] }) },
    "/caixa": { get: rota("Caixa", "Listar caixas", { quem: pode("caixa", "ver"), parametros: [query("abertos", sim)], resposta: lista(ref("Caixa")) }) },
    "/caixa/meu": { get: rota("Caixa", "O meu caixa aberto", { quem: pode("caixa", "ver"), resposta: ref("Caixa") }) },
    "/caixa/{id}": { get: rota("Caixa", "Ver um caixa com os movimentos", { id: true, quem: pode("caixa", "ver"), erros: [400, 404] }) },
    "/caixa/{id}/fechar": { post: rota("Caixa", "Fechar o caixa com o dinheiro contado", { id: true, quem: pode("caixa", "fechar"), corpo: obj({ valor_final: { type: "number", minimum: 0 }, observacoes: texto() }, ["valor_final"]), erros: [400, 404, 409] }) },
    "/caixa/{id}/movimento": { post: rota("Caixa", "Entrada ou saída de dinheiro no caixa", { idempotente: true, id: true, quem: pode("caixa", "abrir"), corpo: obj({ tipo: { type: "string", enum: ["entrada", "saida"] }, valor: { type: "number", exclusiveMinimum: 0 }, descricao: texto() }, ["tipo", "valor"]), erros: [400, 404, 409] }) },

    // promocoes
    "/promocoes": {
        get: rota("Promoções", "Listar promoções"),
        post: rota("Promoções", "Criar uma promoção", { quem: admin, codigo: 201, corpo: ref("Promocao"), erros: [400] })
    },
    "/promocoes/ativas": { get: rota("Promoções", "Promoções a valer hoje") },
    "/promocoes/{id}": {
        put: rota("Promoções", "Mudar uma promoção", { id: true, quem: admin, corpo: ref("Promocao"), erros: [400, 404] }),
        delete: rota("Promoções", "Apagar uma promoção", { id: true, quem: admin, erros: [404] })
    },
    "/promocoes/{id}/toggle": { put: rota("Promoções", "Ligar ou desligar uma promoção", { id: true, quem: admin, corpo: obj({ ativa: sim }, ["ativa"]), erros: [400, 404] }) },

    // relatorios e painel
    "/relatorios/vendas": { get: rota("Relatórios", "Relatório de vendas de um período", {
        quem: pode("relatorios", "ver"), parametros: [query("inicio", { type: "string", format: "date" }), query("fim", { type: "string", format: "date" })], erros: [400]
    }) },
    "/relatorios/stock": { get: rota("Relatórios", "Relatório de stock", { quem: pode("relatorios", "ver") }) },
    "/api/dashboard": { get: rota("Relatórios", "Números do painel inicial", {
        descricao: "Quem não tem a permissão de relatórios só vê as próprias vendas. O lucro só aparece ao administrador.",
        parametros: [query("periodo", { type: "string", enum: ["Hoje", "Ontem", "Semana", "Mês"], default: "Hoje" })], erros: [400]
    }) },
    "/notificacoes/resumo": { get: rota("Notificações", "Contagens para o sino (stock baixo, validades, mensagens)") },
    "/notificacoes/alertas": { get: rota("Notificações", "Alertas de stock", { quem: pode("produtos", "ver") }) },

    // conversa interna
    "/chat": { get: rota("Conversa interna", "As minhas conversas") },
    "/chat/pessoas": { get: rota("Conversa interna", "Pessoas com quem posso falar") },
    "/chat/pesquisa": { get: rota("Conversa interna", "Pesquisar nas mensagens", { parametros: [query("termo", texto())] }) },
    "/chat/anexos/{id}": { get: rota("Conversa interna", "Descarregar um anexo", { id: true, devolve: "O ficheiro", erros: [403, 404] }) },
    "/chat/pessoal": { post: rota("Conversa interna", "Abrir conversa com uma pessoa", { corpo: obj({ usuario_id: inteiro }, ["usuario_id"]), erros: [400, 404] }) },
    "/chat/equipas": { post: rota("Conversa interna", "Criar uma equipa", { quem: admin, codigo: 201, corpo: obj({ nome: texto(60), membros: lista(inteiro) }, ["nome", "membros"]), erros: [400] }) },
    "/chat/equipas/{id}": {
        put: rota("Conversa interna", "Mudar uma equipa", { id: true, quem: admin, corpo: obj({ nome: texto(60), membros: lista(inteiro) }, ["nome", "membros"]), erros: [400, 404] }),
        delete: rota("Conversa interna", "Apagar uma equipa", { id: true, quem: admin, erros: [404] })
    },
    "/chat/{id}/mensagens": {
        get: rota("Conversa interna", "Mensagens de uma conversa", { id: true, parametros: [query("antes", inteiro, "para carregar mais antigas"), query("desde", inteiro, "só as novas")], erros: [403] }),
        post: rota("Conversa interna", "Enviar uma mensagem", { id: true, codigo: 201, corpo: obj({ texto: texto() }, ["texto"]), erros: [400, 403] }),
        delete: rota("Conversa interna", "Limpar a conversa para mim", { id: true, erros: [403] })
    },
    "/chat/{id}/anexos": { post: rota("Conversa interna", "Enviar um anexo (imagem ou PDF até 5 MB)", {
        id: true, codigo: 201, binario: true, parametros: [query("nome", texto(150))],
        corpo: { ...imagem, "application/pdf": { schema: { type: "string", format: "binary" } } }, erros: [400, 403]
    }) },
    "/chat/{id}/lidas": { put: rota("Conversa interna", "Marcar como lidas", { id: true, corpo: obj({ ate: inteiro }), erros: [400, 403] }) },

    // whatsapp
    "/mensagens": { get: rota("WhatsApp", "Conversas de WhatsApp com clientes", { quem: pode("clientes", "ver") }) },
    "/mensagens/{telefone}": { get: rota("WhatsApp", "Mensagens com um número", { quem: pode("clientes", "ver"), parametros: [{ name: "telefone", in: "path", required: true, schema: texto() }] }) },
    "/mensagens/{telefone}/lidas": { put: rota("WhatsApp", "Marcar como lidas", { quem: pode("clientes", "ver"), parametros: [{ name: "telefone", in: "path", required: true, schema: texto() }], corpo: obj({ ate: inteiro }), erros: [400] }) },
    "/whatsapp/webhook": {
        get: rota("WhatsApp", "Confirmação do webhook pela Meta", { publica: true, parametros: [query("hub.mode", texto()), query("hub.verify_token", texto()), query("hub.challenge", texto())], erros: [403] }),
        post: rota("WhatsApp", "Mensagens que chegam do WhatsApp", { publica: true, descricao: "Só aceita pedidos com a assinatura certa da Meta (cabeçalho `X-Hub-Signature-256`). Dá 404 se o WhatsApp não estiver ligado.", erros: [400, 401, 404] })
    },

    // tempo real
    "/eventos": { get: rota("Tempo real", "Avisos quando algo muda (server-sent events)", {
        descricao: [
            "Fica aberto e manda um aviso sempre que há uma venda, um pagamento, uma mudança de stock, de caixa ou de clientes. O painel usa-o para se atualizar sozinho.",
            "",
            "O aviso só diz o que mudou, por exemplo `event: mudanca` com `data: {\"tipo\":\"vendas\"}`. Quem o recebe volta a pedir os números com as suas próprias permissões, por isso ninguém fica a saber o que não pode ver.",
            "",
            "Tipos: `vendas`, `stock`, `caixa`, `clientes` e `tudo`. A ligação fecha sozinha quando a sessão termina. No máximo 5 ligações por conta.",
            "",
            "No Swagger esta rota não acaba de carregar, porque nunca fecha: experimenta-a com `curl -N -H \"Authorization: Bearer TOKEN\" .../eventos`."
        ].join("\n"),
        devolve: "Fluxo de avisos (text/event-stream)", erros: [429]
    }) },

    // auditoria
    "/auditoria": { get: rota("Auditoria", "Quem mudou o quê e quando", {
        quem: admin,
        descricao: "Cada mudança importante (preços, stock, contas, permissões, vendas canceladas, caixa) fica guardada com o valor de antes e o de depois. Só se pode ler: não há forma de mudar nem apagar o registo. As senhas nunca aparecem, só que foram alteradas.",
        parametros: [
            query("tabela", { type: "string", enum: ["produtos", "categorias", "fornecedores", "clientes", "usuarios", "permissoes", "configuracoes_loja", "promocoes", "vendas", "encomendas", "caixas", "movimentos_caixa"] }),
            query("registo_id", inteiro, "o histórico de uma linha só, por exemplo de um produto"),
            query("usuario_id", inteiro, "só o que uma pessoa fez"),
            query("acao", texto(20)), query("inicio", { type: "string", format: "date" }), query("fim", { type: "string", format: "date" }),
            query("pagina", { type: "integer", minimum: 1, default: 1 }), query("limite", { type: "integer", minimum: 1, maximum: 100, default: 20 })
        ],
        resposta: { allOf: [ref("Paginado"), obj({ registos: lista(ref("Auditoria")) })] }, erros: [400]
    }) },

    // copias
    "/copias": {
        get: rota("Cópias de segurança", "Listar as cópias da base", { quem: admin }),
        post: rota("Cópias de segurança", "Fazer uma cópia agora", { quem: admin, codigo: 201 })
    },
    "/copias/{nome}": { get: rota("Cópias de segurança", "Descarregar uma cópia", { quem: admin, parametros: [{ name: "nome", in: "path", required: true, schema: texto() }], devolve: "O ficheiro da cópia", erros: [400, 404] }) }
}

module.exports = {
    openapi: "3.0.3",
    info: {
        title: "Tinany Market API",
        version: "1.0.0",
        description: [
            "API do sistema de ponto de venda Tinany Market: vendas, stock, caixa, clientes e relatórios.",
            "",
            "**Para experimentar:** abre `POST /login`, carrega em *Try it out* e depois em *Execute* (a conta de visita já vem escrita).",
            "Copia o `token` da resposta, carrega em **Authorize** no topo e cola-o. A partir daí podes experimentar as outras rotas.",
            "",
            "Cada conta tem um nível de acesso (admin, gerente, caixa ou operador) e cada nível tem as suas permissões.",
            "Quando a conta não pode fazer uma ação a resposta é `403` e a tentativa fica registada."
        ].join("\n")
    },
    servers: [{ url: "/", description: "este servidor" }],
    security: [{ token: [] }],
    components: {
        securitySchemes: { token: { type: "http", scheme: "bearer", bearerFormat: "JWT", description: "O token que o /login devolve" } },
        schemas
    },
    paths
}
