set names utf8mb4;

-- o que o cliente devolveu de uma venda, uma linha por produto
-- a venda fica so com o que o cliente levou, aqui guarda-se o que saiu dela
CREATE TABLE IF NOT EXISTS devolucoes (
    id INT NOT NULL AUTO_INCREMENT,
    venda_id INT NOT NULL,
    produto_id INT NOT NULL,
    quantidade INT NOT NULL,
    valor DECIMAL(10,2) NOT NULL,
    voltou_ao_stock TINYINT(1) NOT NULL DEFAULT 1,
    motivo VARCHAR(255) NOT NULL,
    usuario_id INT NULL,
    criado_em TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_devolucoes_venda (venda_id),
    KEY idx_devolucoes_produto (produto_id),
    CONSTRAINT devolucoes_venda FOREIGN KEY (venda_id) REFERENCES vendas (id) ON DELETE CASCADE,
    CONSTRAINT devolucoes_produto FOREIGN KEY (produto_id) REFERENCES produtos (id),
    CONSTRAINT devolucoes_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
