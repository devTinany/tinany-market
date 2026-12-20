set names utf8mb4;

-- dados do perfil; a imagem segue a mesma regra dos produtos
ALTER TABLE usuarios
    ADD COLUMN telefone VARCHAR(20) NULL,
    ADD COLUMN data_nascimento DATE NULL,
    ADD COLUMN genero ENUM('masculino', 'feminino') NULL,
    ADD COLUMN localizacao VARCHAR(150) NULL,
    ADD COLUMN codigo_postal VARCHAR(20) NULL,
    ADD COLUMN imagem VARCHAR(255) NULL,
    ADD COLUMN bloqueado TINYINT(1) NOT NULL DEFAULT 0;

-- as contas bloqueadas ate aqui eram as que nao tinham senha
UPDATE usuarios SET bloqueado = 1 WHERE senha IS NULL;

CREATE TABLE sessoes (
    id CHAR(36) NOT NULL PRIMARY KEY,
    usuario_id INT NOT NULL,
    navegador VARCHAR(255) NULL,
    criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    vista_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_sessoes_usuario (usuario_id),
    CONSTRAINT sessoes_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- guarda-se so o resumo do codigo, nunca o codigo do link
CREATE TABLE recuperacoes_senha (
    usuario_id INT NOT NULL PRIMARY KEY,
    codigo CHAR(64) NOT NULL UNIQUE,
    criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT recuperacoes_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE configuracoes_usuario (
    usuario_id INT NOT NULL PRIMARY KEY,
    tema ENUM('claro', 'escuro', 'sistema') NOT NULL DEFAULT 'claro',
    letra ENUM('pequena', 'media', 'grande') NOT NULL DEFAULT 'media',
    avisar_stock TINYINT(1) NOT NULL DEFAULT 1,
    avisar_mensagens TINYINT(1) NOT NULL DEFAULT 1,
    sino_toca TINYINT(1) NOT NULL DEFAULT 1,
    formato_data ENUM('dma', 'amd') NOT NULL DEFAULT 'dma',
    hora_12 TINYINT(1) NOT NULL DEFAULT 0,
    CONSTRAINT configuracoes_do_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- uma linha so, com os dados que saem no recibo
CREATE TABLE configuracoes_loja (
    id TINYINT NOT NULL PRIMARY KEY DEFAULT 1,
    nome VARCHAR(100) NOT NULL,
    endereco VARCHAR(150) NOT NULL DEFAULT '',
    telefone VARCHAR(30) NOT NULL DEFAULT '',
    nif VARCHAR(20) NOT NULL DEFAULT '',
    slogan VARCHAR(100) NOT NULL DEFAULT '',
    metodos SET('dinheiro', 'cartao', 'multicaixa', 'transferencia') NOT NULL,
    suporte VARCHAR(30) NOT NULL DEFAULT '',
    CONSTRAINT uma_linha CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO configuracoes_loja (nome, endereco, telefone, nif, slogan, metodos)
VALUES ('Supermercado', 'rua principal, n 123, luanda', '+244 939 365 621', '123456789', 'Qualidade e preço justo',
        'dinheiro,cartao,multicaixa,transferencia');
