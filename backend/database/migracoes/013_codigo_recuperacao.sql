set names utf8mb4;

-- codigo de 6 numeros que vai no email para mudar a senha
-- guarda-se so o resumo, vale 10 minutos e aceita 5 tentativas
CREATE TABLE IF NOT EXISTS codigos_recuperacao (
    usuario_id INT NOT NULL PRIMARY KEY,
    codigo CHAR(64) NOT NULL,
    tentativas TINYINT NOT NULL DEFAULT 0,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT codigos_recuperacao_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
