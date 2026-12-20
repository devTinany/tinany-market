set names utf8mb4;

-- custo e iva ficam na venda, para os relatorios nao somarem tudo outra vez
-- custo null: falta o custo de algum produto
ALTER TABLE vendas
    ADD COLUMN custo DECIMAL(12,2) NULL AFTER desconto,
    ADD COLUMN total_iva DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER custo;

UPDATE vendas v JOIN (
    SELECT venda_id, IF(COUNT(*) = COUNT(preco_custo), SUM(preco_custo * quantidade), NULL) AS custo
    FROM itens_venda GROUP BY venda_id
) k ON k.venda_id = v.id SET v.custo = k.custo;

UPDATE vendas v JOIN (
    SELECT venda_id, SUM(valor) AS valor FROM (
        SELECT venda_id, ROUND(SUM(a_pagar) * iva / (100 + iva), 2) AS valor
        FROM itens_venda WHERE iva IS NOT NULL GROUP BY venda_id, iva
    ) t GROUP BY venda_id
) i ON i.venda_id = v.id SET v.total_iva = i.valor;

-- para as listas e os relatorios nao lerem a tabela toda
ALTER TABLE vendas
    ADD INDEX idx_vendas_data (data_venda),
    ADD INDEX idx_vendas_relatorio (status, data_venda, usuario_id, cliente_id, total, desconto, custo, total_iva);
ALTER TABLE itens_venda
    ADD INDEX idx_itens_relatorio (venda_id, produto_id, quantidade, subtotal, iva, a_pagar);
ALTER TABLE pagamentos
    ADD INDEX idx_pagamentos_relatorio (venda_id, metodo, valor_pago, troco);
ALTER TABLE produtos
    ADD COLUMN por_repor TINYINT(1) AS (estoque <= estoque_minimo) VIRTUAL,
    ADD INDEX idx_produtos_nome (nome),
    ADD INDEX idx_produtos_repor (por_repor, estoque);
ALTER TABLE clientes
    ADD INDEX idx_clientes_nome (nome),
    ADD INDEX idx_clientes_criado (criado_em);
ALTER TABLE movimentacoes_estoque ADD INDEX idx_movimentacoes_data (criado_em);
ALTER TABLE sessoes ADD INDEX idx_sessoes_criada (criada_em);
