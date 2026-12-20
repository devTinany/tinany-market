-- desconto dado em cada venda
ALTER TABLE vendas ADD COLUMN desconto DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER total;

-- venda criada quando a encomenda e entregue
ALTER TABLE encomendas
    ADD COLUMN venda_id INT NULL AFTER usuario_id,
    ADD CONSTRAINT encomendas_venda FOREIGN KEY (venda_id) REFERENCES vendas (id) ON DELETE SET NULL;

-- mensagens recebidas no whatsapp da loja
CREATE TABLE mensagens_whatsapp (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(191) NOT NULL UNIQUE,
    telefone VARCHAR(20) NOT NULL,
    nome VARCHAR(150) NULL,
    texto TEXT NOT NULL,
    lida TINYINT(1) NOT NULL DEFAULT 0,
    recebida_em DATETIME NOT NULL,
    KEY idx_mensagens_telefone (telefone),
    KEY idx_mensagens_lida (lida)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
