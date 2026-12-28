set names utf8mb4;

-- quantas unidades de cada produto acabam em cada dia
-- nao se mexe aqui a cada venda: parte-se do principio que sai primeiro o que acaba mais cedo
CREATE TABLE IF NOT EXISTS validades (
    id INT NOT NULL AUTO_INCREMENT,
    produto_id INT NOT NULL,
    validade DATE NOT NULL,
    quantidade INT NOT NULL,
    criado_em TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY produto_validade (produto_id, validade),
    KEY idx_validades_data (validade),
    CONSTRAINT validades_produto FOREIGN KEY (produto_id) REFERENCES produtos (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
