set names utf8mb4;

-- quem mudou o que e quando, com os valores de antes e de depois
-- so se acrescentam linhas: nao ha rota para mudar nem apagar
-- sem chave estrangeira para o utilizador, para o registo ficar mesmo que a conta seja apagada
CREATE TABLE IF NOT EXISTS auditoria (
    id BIGINT NOT NULL AUTO_INCREMENT,
    usuario_id INT NULL,
    usuario_nome VARCHAR(100) NULL,
    acao VARCHAR(20) NOT NULL,
    tabela VARCHAR(50) NOT NULL,
    registo_id INT NULL,
    antes JSON NULL,
    depois JSON NULL,
    motivo VARCHAR(255) NULL,
    ip VARCHAR(45) NULL,
    criado_em TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_auditoria_registo (tabela, registo_id),
    KEY idx_auditoria_data (criado_em),
    KEY idx_auditoria_usuario (usuario_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
