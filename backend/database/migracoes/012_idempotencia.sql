set names utf8mb4;

-- pedidos que nao se podem repetir (fechar venda, pagar): a mesma chave devolve a mesma resposta
-- a chave e de cada conta, para uma conta nunca receber a resposta de outra
-- as linhas com mais de um dia apagam-se sozinhas
CREATE TABLE IF NOT EXISTS idempotencia (
    usuario_id INT NOT NULL,
    chave VARCHAR(64) NOT NULL,
    rota VARCHAR(150) NOT NULL,
    impressao CHAR(64) NOT NULL,
    estado VARCHAR(10) NOT NULL DEFAULT 'a_correr',
    codigo SMALLINT NULL,
    resposta JSON NULL,
    criado_em TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (usuario_id, chave),
    KEY idx_idempotencia_data (criado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
