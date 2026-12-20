set names utf8mb4;

-- os precos de venda ja incluem o iva
ALTER TABLE configuracoes_loja
    ADD COLUMN iva_ligado TINYINT(1) NOT NULL DEFAULT 0,
    ADD COLUMN iva TINYINT UNSIGNED NOT NULL DEFAULT 14,
    ADD COLUMN papel TINYINT UNSIGNED NOT NULL DEFAULT 80,
    ADD COLUMN imprimir_sozinho TINYINT(1) NOT NULL DEFAULT 0;

-- null: usa a taxa da loja
ALTER TABLE produtos ADD COLUMN iva TINYINT UNSIGNED NULL AFTER preco_custo;

-- taxa no momento da venda (null: vendido sem iva) e valor do produto ja com os descontos
ALTER TABLE itens_venda
    ADD COLUMN iva TINYINT UNSIGNED NULL AFTER preco_custo,
    ADD COLUMN a_pagar DECIMAL(10,2) NULL AFTER subtotal;
