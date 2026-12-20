-- custo do produto no momento da venda, para calcular o lucro
ALTER TABLE itens_venda ADD COLUMN preco_custo DECIMAL(10,2) NULL AFTER preco_unitario;
