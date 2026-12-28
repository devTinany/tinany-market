const conexao = require("../database/conexao")
const transacao = require("../database/transacao")
const { apagarFicheiro } = require("./imagemService")
const validades = require("./validadeService")
const devolucoes = require("./devolucaoService")
 
async function carregarProdutos() {
    let [produtos] = await conexao.query(`
        SELECT p.*, c.nome AS categoria_nome, f.nome AS fornecedor_nome
        FROM produtos p 
        LEFT JOIN categorias c ON p.categoria_id = c.id
        LEFT JOIN fornecedores f ON p.fornecedor_id = f.id
    `)
    return produtos
}

async function registarMovimento(con, produtoId, tipo, quantidade, anterior, novo, motivo, usuarioId) {
    await con.query(
        `INSERT INTO movimentacoes_estoque (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [produtoId, tipo, quantidade, anterior, novo, motivo, usuarioId]
    )
}

async function criarProduto({ validade, ...dados }, usuarioId) {
    await validades.garantirTabela()
    return transacao(async (con) => {
        let [resultado] = await con.query("INSERT INTO produtos SET ?", [dados])
        if (dados.estoque > 0) {
            await registarMovimento(con, resultado.insertId, "entrada", dados.estoque, 0, dados.estoque, "Stock inicial", usuarioId)
            if (validade) await validades.juntarLote(con, resultado.insertId, dados.estoque, validade)
        }
        return { id: resultado.insertId, ...dados }
    })
}

// so muda os campos que vierem em dados
async function alterarProduto(id, dados, usuarioId) {
    await validades.garantirTabela()
    return transacao(async (con) => {
        let [produtos] = await con.query("SELECT estoque FROM produtos WHERE id = ? FOR UPDATE", [id])
        if (produtos.length === 0) return null

        if (dados.estoque > produtos[0].estoque) await validades.acertarLotes(con, id, produtos[0].estoque)
        await con.query("UPDATE produtos SET ? WHERE id = ?", [dados, id])

        let anterior = produtos[0].estoque
        if (dados.estoque !== undefined && dados.estoque !== anterior) {
            await registarMovimento(con, id, "ajuste", dados.estoque - anterior, anterior, dados.estoque, "Edição do produto", usuarioId)
        }
        return { id, ...dados }
    })
}

async function eliminarProduto(id) {
    await devolucoes.garantirTabela()
    let imagem = await transacao(async (con) => {
        let [produtos] = await con.query("SELECT imagem FROM produtos WHERE id = ? FOR UPDATE", [id])
        if (produtos.length === 0) return null

        let [[usado]] = await con.query(
            `SELECT EXISTS(SELECT 1 FROM itens_venda WHERE produto_id = ?) OR EXISTS(SELECT 1 FROM devolucoes WHERE produto_id = ?) AS vendas,
                    EXISTS(SELECT 1 FROM itens_encomenda WHERE produto_id = ?) AS encomendas`,
            [id, id, id]
        )
        if (usado.vendas || usado.encomendas) {
            let erro = new Error("não é possível eliminar: o produto já tem vendas ou encomendas")
            erro.code = "PRODUTO_EM_USO"
            throw erro
        }

        await con.query("DELETE FROM movimentacoes_estoque WHERE produto_id = ?", [id])
        await con.query("DELETE FROM produtos WHERE id = ?", [id])
        return { nome: produtos[0].imagem }
    })

    if (!imagem) return false
    await apagarFicheiro(imagem.nome)
    return true
}

async function entradaEstoque(id, quantidade, motivo, usuarioId, validade) {
    await validades.garantirTabela()
    return transacao(async (con) => {
        let [produtos] = await con.query("SELECT estoque FROM produtos WHERE id = ? FOR UPDATE", [id])
        if (produtos.length === 0) {
            return null
        }

        let estoqueAnterior = produtos[0].estoque
        let estoqueNovo = estoqueAnterior + quantidade

        await validades.acertarLotes(con, id, estoqueAnterior)
        if (validade) await validades.juntarLote(con, id, quantidade, validade)
        await con.query("UPDATE produtos SET estoque = ? WHERE id = ?", [estoqueNovo, id])

        await con.query(
            `INSERT INTO movimentacoes_estoque (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id) 
             VALUES (?, 'entrada', ?, ?, ?, ?, ?)`,
            [id, quantidade, estoqueAnterior, estoqueNovo, motivo || 'Entrada manual', usuarioId]
        )

        let [produtoAtualizado] = await con.query(
            `SELECT p.*, c.nome AS categoria_nome, f.nome AS fornecedor_nome FROM produtos p 
             LEFT JOIN categorias c ON p.categoria_id = c.id 
             LEFT JOIN fornecedores f ON p.fornecedor_id = f.id WHERE p.id = ?`, [id]
        )
        return produtoAtualizado[0]

    })
}


async function saidaEstoque(id, quantidade, motivo, usuarioId) {
    return transacao(async (con) => {
        let [produtos] = await con.query("SELECT estoque FROM produtos WHERE id = ? FOR UPDATE", [id])
        if (produtos.length === 0) {
            return null
        }

        let estoqueAnterior = produtos[0].estoque
        if (estoqueAnterior < quantidade) {
            return null 
        }

        let estoqueNovo = estoqueAnterior - quantidade

        await con.query("UPDATE produtos SET estoque = ? WHERE id = ?", [estoqueNovo, id])

        await con.query(
            `INSERT INTO movimentacoes_estoque (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id) 
             VALUES (?, 'saida', ?, ?, ?, ?, ?)`,
            [id, quantidade, estoqueAnterior, estoqueNovo, motivo || 'Saída manual', usuarioId]
        )

        let [produtoAtualizado] = await con.query(
            `SELECT p.*, c.nome AS categoria_nome, f.nome AS fornecedor_nome FROM produtos p 
             LEFT JOIN categorias c ON p.categoria_id = c.id 
             LEFT JOIN fornecedores f ON p.fornecedor_id = f.id WHERE p.id = ?`, [id]
        )
        return produtoAtualizado[0]

    })
}

async function ajusteEstoque(id, quantidadeFinal, motivo, usuarioId) {
    await validades.garantirTabela()
    return transacao(async (con) => {
        let [produtos] = await con.query("SELECT estoque FROM produtos WHERE id = ? FOR UPDATE", [id])
        if (produtos.length === 0) {
            return null
        }

        let estoqueAnterior = produtos[0].estoque
        let diferenca = quantidadeFinal - estoqueAnterior

        if (diferenca > 0) await validades.acertarLotes(con, id, estoqueAnterior)
        await con.query("UPDATE produtos SET estoque = ? WHERE id = ?", [quantidadeFinal, id])

        await con.query(
            `INSERT INTO movimentacoes_estoque (produto_id, tipo, quantidade, estoque_anterior, estoque_novo, motivo, usuario_id) 
             VALUES (?, 'ajuste', ?, ?, ?, ?, ?)`,
            [id, diferenca, estoqueAnterior, quantidadeFinal, motivo || 'Ajuste de inventário', usuarioId]
        )

        let [produtoAtualizado] = await con.query(
            `SELECT p.*, c.nome AS categoria_nome, f.nome AS fornecedor_nome FROM produtos p 
             LEFT JOIN categorias c ON p.categoria_id = c.id 
             LEFT JOIN fornecedores f ON p.fornecedor_id = f.id WHERE p.id = ?`, [id]
        )
        return produtoAtualizado[0]

    })
}

async function listarHistorico(produtoId) {
    let [historico] = await conexao.query(
        `SELECT m.*, u.nome AS usuario_nome, p.nome AS produto_nome
         FROM movimentacoes_estoque m
         LEFT JOIN usuarios u ON m.usuario_id = u.id
         JOIN produtos p ON m.produto_id = p.id
         WHERE m.produto_id = ?
         ORDER BY m.criado_em DESC, m.id DESC`,
        [produtoId]
    )
    return historico
}

async function listarTodoHistorico() {
    let [historico] = await conexao.query(
        `SELECT m.*, u.nome AS usuario_nome, p.nome AS produto_nome
         FROM movimentacoes_estoque m
         LEFT JOIN usuarios u ON m.usuario_id = u.id
         JOIN produtos p ON m.produto_id = p.id
         ORDER BY m.criado_em DESC, m.id DESC
         LIMIT 100`
    )
    return historico
}

async function definirEstoqueMinimo(id, estoqueMinimo) {
    let [resultado] = await conexao.query(
        "UPDATE produtos SET estoque_minimo = ? WHERE id = ?", [estoqueMinimo, id]
    )
    if (resultado.affectedRows === 0) return null

    let [produtos] = await conexao.query("SELECT * FROM produtos WHERE id = ?", [id])
    return produtos[0]
}

async function produtosSemEstoque() {
    let [produtos] = await conexao.query("SELECT * FROM produtos WHERE estoque = 0")
    return produtos
}

async function produtosEstoqueBaixo() {
    let [produtos] = await conexao.query(
        "SELECT * FROM produtos WHERE estoque <= estoque_minimo AND estoque > 0"
    )
    return produtos
}

// condicoes usadas na lista e na contagem
function condicoes(filtros) {
    let sql = " WHERE 1=1"
    let params = []

    if (filtros.nome) {
        sql += " AND (p.nome LIKE ? OR p.codigo_barras LIKE ?)"
        params.push(`%${filtros.nome}%`, `${filtros.nome}%`)
    }
    if (filtros.categoria_id === "nenhuma") {
        sql += " AND p.categoria_id IS NULL"
    } else if (filtros.categoria_id) {
        sql += " AND p.categoria_id = ?"
        params.push(Number(filtros.categoria_id))
    }
    if (filtros.preco_min) {
        sql += " AND p.preco >= ?"
        params.push(Number(filtros.preco_min))
    }
    if (filtros.preco_max) {
        sql += " AND p.preco <= ?"
        params.push(Number(filtros.preco_max))
    }
    if (filtros.estoque_min) {
        sql += " AND p.estoque >= ?"
        params.push(Number(filtros.estoque_min))
    }
    if (filtros.estoque_max) {
        sql += " AND p.estoque <= ?"
        params.push(Number(filtros.estoque_max))
    }
    if (filtros.situacao === "baixo") sql += " AND p.estoque > 0 AND p.estoque <= p.estoque_minimo"
    if (filtros.situacao === "esgotado") sql += " AND p.estoque = 0"

    return { sql, params }
}

const ordens = {
    nome_asc: "p.nome ASC",
    nome_desc: "p.nome DESC",
    preco_asc: "p.preco ASC",
    preco_desc: "p.preco DESC",
    estoque_asc: "p.estoque ASC",
    estoque_desc: "p.estoque DESC"
}

async function pesquisarProdutos(filtros, pagina, limite) {
    let { sql, params } = condicoes(filtros)
    let ordem = `${ordens[filtros.ordenar] || ordens.nome_asc}, p.id`
    let [produtos] = await conexao.query(
        `SELECT p.id, p.nome, p.codigo_barras, p.preco, p.preco_custo, p.iva, p.estoque, p.estoque_minimo, p.imagem,
                p.categoria_id, p.fornecedor_id, c.nome AS categoria_nome, f.nome AS fornecedor_nome
         FROM (SELECT p.id FROM produtos p ${sql} ORDER BY ${ordem} LIMIT ? OFFSET ?) pagina
         JOIN produtos p ON p.id = pagina.id
         LEFT JOIN categorias c ON p.categoria_id = c.id
         LEFT JOIN fornecedores f ON p.fornecedor_id = f.id
         ORDER BY ${ordem}`,
        [...params, limite, (pagina - 1) * limite]
    )
    return produtos
}

async function contarProdutos(filtros) {
    let { sql, params } = condicoes(filtros)
    let [resultado] = await conexao.query("SELECT COUNT(*) AS total FROM produtos p" + sql, params)
    return resultado[0].total
}


module.exports = {
    registarMovimento,
    carregarProdutos,
    criarProduto,
    alterarProduto,
    eliminarProduto,
    entradaEstoque,          
    saidaEstoque,            
    ajusteEstoque,           
    definirEstoqueMinimo,
    produtosSemEstoque,
    produtosEstoqueBaixo,
    pesquisarProdutos,
    contarProdutos,
    listarHistorico,         
    listarTodoHistorico      
}