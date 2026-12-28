set names utf8mb4;

-- vendas feitas sem internet: a chave vem do aparelho e fica para sempre,
-- para a mesma venda nunca entrar duas vezes, mesmo que chegue dias depois
CREATE TABLE IF NOT EXISTS vendas_sem_rede (
    usuario_id INT NOT NULL,
    chave VARCHAR(64) NOT NULL,
    venda_id INT NULL,
    recebida_em TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (usuario_id, chave),
    KEY vendas_sem_rede_venda (venda_id),
    CONSTRAINT vendas_sem_rede_venda FOREIGN KEY (venda_id) REFERENCES vendas (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
