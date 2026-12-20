set names utf8mb4;

-- uma equipa tem nome; uma conversa pessoal tem o par de contas, ex: "3-14"
CREATE TABLE conversas (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(60) NULL,
    par VARCHAR(25) NULL UNIQUE,
    todos TINYINT(1) NOT NULL DEFAULT 0,
    criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- lida_ate e limpa_ate sao o id da ultima mensagem lida ou apagada por essa pessoa
CREATE TABLE conversas_membros (
    conversa_id INT NOT NULL,
    usuario_id INT NOT NULL,
    lida_ate INT NOT NULL DEFAULT 0,
    limpa_ate INT NOT NULL DEFAULT 0,
    PRIMARY KEY (conversa_id, usuario_id),
    KEY idx_membros_usuario (usuario_id),
    CONSTRAINT membros_conversa FOREIGN KEY (conversa_id) REFERENCES conversas (id) ON DELETE CASCADE,
    CONSTRAINT membros_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE mensagens_internas (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    conversa_id INT NOT NULL,
    usuario_id INT NOT NULL,
    texto VARCHAR(2000) NOT NULL DEFAULT '',
    anexo VARCHAR(60) NULL,
    anexo_nome VARCHAR(150) NULL,
    criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_internas_conversa (conversa_id, id),
    CONSTRAINT internas_conversa FOREIGN KEY (conversa_id) REFERENCES conversas (id) ON DELETE CASCADE,
    CONSTRAINT internas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- a equipa onde entram todas as contas
INSERT INTO conversas (nome, todos) VALUES ('Toda a loja', 1);
INSERT INTO conversas_membros (conversa_id, usuario_id) SELECT c.id, u.id FROM conversas c JOIN usuarios u;
