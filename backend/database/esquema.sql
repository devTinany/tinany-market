-- cria as tabelas da loja numa base de dados vazia
-- ja inclui as migracoes ate 016_vendas_sem_rede.sql, numa base nova nao e preciso corre-las
-- feito com: npm run gerar-esquema
--
-- 1. criar a base:  create database mercado character set utf8mb4 collate utf8mb4_0900_ai_ci;
-- 2. correr:        mysql -u root -p mercado < database/esquema.sql
-- 3. criar o admin: npm run criar-admin

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE `auditoria` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `usuario_id` int DEFAULT NULL,
  `usuario_nome` varchar(100) DEFAULT NULL,
  `acao` varchar(20) NOT NULL,
  `tabela` varchar(50) NOT NULL,
  `registo_id` int DEFAULT NULL,
  `antes` json DEFAULT NULL,
  `depois` json DEFAULT NULL,
  `motivo` varchar(255) DEFAULT NULL,
  `ip` varchar(45) DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_auditoria_registo` (`tabela`,`registo_id`),
  KEY `idx_auditoria_data` (`criado_em`),
  KEY `idx_auditoria_usuario` (`usuario_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `caixas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL,
  `data_abertura` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `data_fechamento` timestamp NULL DEFAULT NULL,
  `valor_inicial` decimal(10,2) DEFAULT '0.00',
  `valor_final` decimal(10,2) DEFAULT NULL,
  `status` enum('aberto','fechado') DEFAULT 'aberto',
  `observacoes` text,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  CONSTRAINT `caixas_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `categorias` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(100) NOT NULL,
  `descricao` text,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `imagem` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nome` (`nome`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `clientes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(150) NOT NULL,
  `telefone` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `endereco` varchar(255) DEFAULT NULL,
  `nif` varchar(20) DEFAULT NULL,
  `pontos` int DEFAULT '0',
  `total_compras` decimal(10,2) DEFAULT '0.00',
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_clientes_nome` (`nome`),
  KEY `idx_clientes_criado` (`criado_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `codigos_recuperacao` (
  `usuario_id` int NOT NULL,
  `codigo` char(64) NOT NULL,
  `tentativas` tinyint NOT NULL DEFAULT '0',
  `criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`usuario_id`),
  CONSTRAINT `codigos_recuperacao_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `configuracoes_loja` (
  `id` tinyint NOT NULL DEFAULT '1',
  `nome` varchar(100) NOT NULL,
  `endereco` varchar(150) NOT NULL DEFAULT '',
  `telefone` varchar(30) NOT NULL DEFAULT '',
  `nif` varchar(20) NOT NULL DEFAULT '',
  `slogan` varchar(100) NOT NULL DEFAULT '',
  `metodos` set('dinheiro','cartao','multicaixa','transferencia') NOT NULL,
  `suporte` varchar(30) NOT NULL DEFAULT '',
  `iva_ligado` tinyint(1) NOT NULL DEFAULT '0',
  `iva` tinyint unsigned NOT NULL DEFAULT '14',
  `papel` tinyint unsigned NOT NULL DEFAULT '80',
  `imprimir_sozinho` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  CONSTRAINT `uma_linha` CHECK ((`id` = 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `configuracoes_usuario` (
  `usuario_id` int NOT NULL,
  `tema` enum('claro','escuro','sistema') NOT NULL DEFAULT 'claro',
  `letra` enum('pequena','media','grande') NOT NULL DEFAULT 'media',
  `avisar_stock` tinyint(1) NOT NULL DEFAULT '1',
  `avisar_mensagens` tinyint(1) NOT NULL DEFAULT '1',
  `sino_toca` tinyint(1) NOT NULL DEFAULT '1',
  `formato_data` enum('dma','amd') NOT NULL DEFAULT 'dma',
  `hora_12` tinyint(1) NOT NULL DEFAULT '0',
  `idioma` enum('pt','en','fr') NOT NULL DEFAULT 'pt',
  PRIMARY KEY (`usuario_id`),
  CONSTRAINT `configuracoes_do_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `conversas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(60) DEFAULT NULL,
  `par` varchar(25) DEFAULT NULL,
  `todos` tinyint(1) NOT NULL DEFAULT '0',
  `criada_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `par` (`par`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `conversas_membros` (
  `conversa_id` int NOT NULL,
  `usuario_id` int NOT NULL,
  `lida_ate` int NOT NULL DEFAULT '0',
  `limpa_ate` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`conversa_id`,`usuario_id`),
  KEY `idx_membros_usuario` (`usuario_id`),
  CONSTRAINT `membros_conversa` FOREIGN KEY (`conversa_id`) REFERENCES `conversas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `membros_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `devolucoes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `venda_id` int NOT NULL,
  `produto_id` int NOT NULL,
  `quantidade` int NOT NULL,
  `valor` decimal(10,2) NOT NULL,
  `voltou_ao_stock` tinyint(1) NOT NULL DEFAULT '1',
  `motivo` varchar(255) NOT NULL,
  `usuario_id` int DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_devolucoes_venda` (`venda_id`),
  KEY `idx_devolucoes_produto` (`produto_id`),
  KEY `devolucoes_usuario` (`usuario_id`),
  CONSTRAINT `devolucoes_produto` FOREIGN KEY (`produto_id`) REFERENCES `produtos` (`id`),
  CONSTRAINT `devolucoes_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL,
  CONSTRAINT `devolucoes_venda` FOREIGN KEY (`venda_id`) REFERENCES `vendas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `encomendas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `numero_encomenda` varchar(50) NOT NULL,
  `cliente_id` int NOT NULL,
  `usuario_id` int NOT NULL,
  `venda_id` int DEFAULT NULL,
  `total` decimal(10,2) NOT NULL,
  `estado` enum('pendente','em_preparacao','pronta','entregue','cancelada') DEFAULT 'pendente',
  `observacoes` text,
  `data_previsao` datetime DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `numero_encomenda` (`numero_encomenda`),
  KEY `usuario_id` (`usuario_id`),
  KEY `idx_encomendas_cliente` (`cliente_id`),
  KEY `idx_encomendas_estado` (`estado`),
  KEY `encomendas_venda` (`venda_id`),
  CONSTRAINT `encomendas_ibfk_1` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id`),
  CONSTRAINT `encomendas_ibfk_2` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `encomendas_venda` FOREIGN KEY (`venda_id`) REFERENCES `vendas` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `encomendas_historico` (
  `id` int NOT NULL AUTO_INCREMENT,
  `encomenda_id` int NOT NULL,
  `estado_anterior` varchar(50) DEFAULT NULL,
  `estado_novo` varchar(50) NOT NULL,
  `usuario_id` int DEFAULT NULL,
  `observacoes` text,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `encomenda_id` (`encomenda_id`),
  KEY `usuario_id` (`usuario_id`),
  CONSTRAINT `encomendas_historico_ibfk_1` FOREIGN KEY (`encomenda_id`) REFERENCES `encomendas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `encomendas_historico_ibfk_2` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `fornecedores` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(150) NOT NULL,
  `contacto` varchar(50) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `idempotencia` (
  `usuario_id` int NOT NULL,
  `chave` varchar(64) NOT NULL,
  `rota` varchar(150) NOT NULL,
  `impressao` char(64) NOT NULL,
  `estado` varchar(10) NOT NULL DEFAULT 'a_correr',
  `codigo` smallint DEFAULT NULL,
  `resposta` json DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`usuario_id`,`chave`),
  KEY `idx_idempotencia_data` (`criado_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `itens_encomenda` (
  `id` int NOT NULL AUTO_INCREMENT,
  `encomenda_id` int NOT NULL,
  `produto_id` int NOT NULL,
  `quantidade` int NOT NULL,
  `preco_unitario` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `encomenda_id` (`encomenda_id`),
  KEY `produto_id` (`produto_id`),
  CONSTRAINT `itens_encomenda_ibfk_1` FOREIGN KEY (`encomenda_id`) REFERENCES `encomendas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `itens_encomenda_ibfk_2` FOREIGN KEY (`produto_id`) REFERENCES `produtos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `itens_venda` (
  `id` int NOT NULL AUTO_INCREMENT,
  `venda_id` int NOT NULL,
  `produto_id` int NOT NULL,
  `quantidade` int NOT NULL,
  `preco_unitario` decimal(10,2) NOT NULL,
  `preco_custo` decimal(10,2) DEFAULT NULL,
  `iva` tinyint unsigned DEFAULT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  `a_pagar` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `produto_id` (`produto_id`),
  KEY `idx_itens_relatorio` (`venda_id`,`produto_id`,`quantidade`,`subtotal`,`iva`,`a_pagar`),
  CONSTRAINT `itens_venda_ibfk_1` FOREIGN KEY (`venda_id`) REFERENCES `vendas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `itens_venda_ibfk_2` FOREIGN KEY (`produto_id`) REFERENCES `produtos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `logs_atividade` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int DEFAULT NULL,
  `acao` varchar(100) NOT NULL,
  `modulo` varchar(50) DEFAULT NULL,
  `detalhes` text,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_logs_usuario` (`usuario_id`),
  KEY `idx_logs_data` (`criado_em`),
  CONSTRAINT `logs_atividade_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `mensagens_internas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `conversa_id` int NOT NULL,
  `usuario_id` int NOT NULL,
  `texto` varchar(2000) NOT NULL DEFAULT '',
  `anexo` varchar(60) DEFAULT NULL,
  `anexo_nome` varchar(150) DEFAULT NULL,
  `criada_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_internas_conversa` (`conversa_id`,`id`),
  KEY `internas_usuario` (`usuario_id`),
  CONSTRAINT `internas_conversa` FOREIGN KEY (`conversa_id`) REFERENCES `conversas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `internas_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `mensagens_whatsapp` (
  `id` int NOT NULL AUTO_INCREMENT,
  `codigo` varchar(191) NOT NULL,
  `telefone` varchar(20) NOT NULL,
  `nome` varchar(150) DEFAULT NULL,
  `texto` text NOT NULL,
  `lida` tinyint(1) NOT NULL DEFAULT '0',
  `recebida_em` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo` (`codigo`),
  KEY `idx_mensagens_telefone` (`telefone`),
  KEY `idx_mensagens_lida` (`lida`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `movimentacoes_estoque` (
  `id` int NOT NULL AUTO_INCREMENT,
  `produto_id` int NOT NULL,
  `tipo` enum('entrada','saida','ajuste','venda') NOT NULL,
  `quantidade` int NOT NULL,
  `estoque_anterior` int DEFAULT NULL,
  `estoque_novo` int DEFAULT NULL,
  `motivo` varchar(255) DEFAULT NULL,
  `usuario_id` int DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `produto_id` (`produto_id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `idx_movimentacoes_data` (`criado_em`),
  CONSTRAINT `movimentacoes_estoque_ibfk_1` FOREIGN KEY (`produto_id`) REFERENCES `produtos` (`id`),
  CONSTRAINT `movimentacoes_estoque_ibfk_2` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `movimentos_caixa` (
  `id` int NOT NULL AUTO_INCREMENT,
  `caixa_id` int NOT NULL,
  `tipo` enum('entrada','saida') NOT NULL,
  `valor` decimal(10,2) NOT NULL,
  `descricao` varchar(255) DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `caixa_id` (`caixa_id`),
  CONSTRAINT `movimentos_caixa_ibfk_1` FOREIGN KEY (`caixa_id`) REFERENCES `caixas` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `niveis_acesso` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(50) NOT NULL,
  `descricao` varchar(255) DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nome` (`nome`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `pagamentos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `venda_id` int NOT NULL,
  `metodo` enum('dinheiro','cartao','multicaixa','transferencia') NOT NULL,
  `valor_pago` decimal(10,2) NOT NULL,
  `troco` decimal(10,2) DEFAULT '0.00',
  `data_pagamento` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pagamentos_relatorio` (`venda_id`,`metodo`,`valor_pago`,`troco`),
  CONSTRAINT `pagamentos_ibfk_1` FOREIGN KEY (`venda_id`) REFERENCES `vendas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `permissoes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nivel_acesso_id` int NOT NULL,
  `modulo` varchar(50) NOT NULL,
  `acao` varchar(50) NOT NULL,
  `permitido` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_permissao` (`nivel_acesso_id`,`modulo`,`acao`),
  CONSTRAINT `permissoes_ibfk_1` FOREIGN KEY (`nivel_acesso_id`) REFERENCES `niveis_acesso` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `produtos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(150) NOT NULL,
  `codigo_barras` varchar(30) DEFAULT NULL,
  `categoria_id` int DEFAULT NULL,
  `fornecedor_id` int DEFAULT NULL,
  `preco` decimal(10,2) NOT NULL,
  `preco_custo` decimal(10,2) DEFAULT NULL,
  `iva` tinyint unsigned DEFAULT NULL,
  `estoque` int NOT NULL,
  `estoque_minimo` int NOT NULL DEFAULT '0',
  `categoria` varchar(100) NOT NULL DEFAULT 'Sem categoria',
  `imagem` varchar(255) DEFAULT NULL,
  `por_repor` tinyint(1) GENERATED ALWAYS AS ((`estoque` <= `estoque_minimo`)) VIRTUAL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo_barras` (`codigo_barras`),
  KEY `fk_produto_categoria` (`categoria_id`),
  KEY `fk_produto_fornecedor` (`fornecedor_id`),
  KEY `idx_produtos_nome` (`nome`),
  KEY `idx_produtos_repor` (`por_repor`,`estoque`),
  CONSTRAINT `fk_produto_categoria` FOREIGN KEY (`categoria_id`) REFERENCES `categorias` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_produto_fornecedor` FOREIGN KEY (`fornecedor_id`) REFERENCES `fornecedores` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `promocoes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(100) NOT NULL,
  `descricao` text,
  `tipo` enum('percentual','fixo','quantidade','categoria','valor_minimo') NOT NULL,
  `valor_desconto` decimal(10,2) NOT NULL,
  `produto_id` int DEFAULT NULL,
  `categoria_id` int DEFAULT NULL,
  `quantidade_minima` int DEFAULT '1',
  `valor_minimo_compra` decimal(10,2) DEFAULT '0.00',
  `data_inicio` datetime NOT NULL,
  `data_fim` datetime NOT NULL,
  `ativa` tinyint(1) DEFAULT '1',
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `produto_id` (`produto_id`),
  KEY `categoria_id` (`categoria_id`),
  KEY `idx_promocoes_ativas` (`ativa`,`data_inicio`,`data_fim`),
  CONSTRAINT `promocoes_ibfk_1` FOREIGN KEY (`produto_id`) REFERENCES `produtos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `promocoes_ibfk_2` FOREIGN KEY (`categoria_id`) REFERENCES `categorias` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `recuperacoes_senha` (
  `usuario_id` int NOT NULL,
  `codigo` char(64) NOT NULL,
  `criada_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`usuario_id`),
  UNIQUE KEY `codigo` (`codigo`),
  CONSTRAINT `recuperacoes_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `sessoes` (
  `id` char(36) NOT NULL,
  `usuario_id` int NOT NULL,
  `navegador` varchar(255) DEFAULT NULL,
  `criada_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `vista_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sessoes_usuario` (`usuario_id`),
  KEY `idx_sessoes_criada` (`criada_em`),
  CONSTRAINT `sessoes_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `usuarios` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `senha` varchar(255) DEFAULT NULL,
  `tipo` varchar(20) NOT NULL DEFAULT 'funcionario',
  `nivel_acesso_id` int DEFAULT '4',
  `telefone` varchar(20) DEFAULT NULL,
  `data_nascimento` date DEFAULT NULL,
  `genero` enum('masculino','feminino') DEFAULT NULL,
  `localizacao` varchar(150) DEFAULT NULL,
  `codigo_postal` varchar(20) DEFAULT NULL,
  `imagem` varchar(255) DEFAULT NULL,
  `bloqueado` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_email` (`email`),
  KEY `fk_usuario_nivel` (`nivel_acesso_id`),
  CONSTRAINT `fk_usuario_nivel` FOREIGN KEY (`nivel_acesso_id`) REFERENCES `niveis_acesso` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `validades` (
  `id` int NOT NULL AUTO_INCREMENT,
  `produto_id` int NOT NULL,
  `validade` date NOT NULL,
  `quantidade` int NOT NULL,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `produto_validade` (`produto_id`,`validade`),
  KEY `idx_validades_data` (`validade`),
  CONSTRAINT `validades_produto` FOREIGN KEY (`produto_id`) REFERENCES `produtos` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `vendas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `numero_venda` varchar(50) NOT NULL,
  `usuario_id` int NOT NULL,
  `cliente_id` int DEFAULT NULL,
  `total` decimal(10,2) NOT NULL,
  `desconto` decimal(10,2) NOT NULL DEFAULT '0.00',
  `custo` decimal(12,2) DEFAULT NULL,
  `total_iva` decimal(10,2) NOT NULL DEFAULT '0.00',
  `status` enum('pendente','paga','cancelada') DEFAULT 'pendente',
  `forma_pagamento` varchar(50) DEFAULT 'dinheiro',
  `data_venda` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `numero_venda` (`numero_venda`),
  KEY `usuario_id` (`usuario_id`),
  KEY `cliente_id` (`cliente_id`),
  KEY `idx_vendas_data` (`data_venda`),
  KEY `idx_vendas_relatorio` (`status`,`data_venda`,`usuario_id`,`cliente_id`,`total`,`desconto`,`custo`,`total_iva`),
  CONSTRAINT `vendas_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `vendas_ibfk_2` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `vendas_sem_rede` (
  `usuario_id` int NOT NULL,
  `chave` varchar(64) NOT NULL,
  `venda_id` int DEFAULT NULL,
  `recebida_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`usuario_id`,`chave`),
  KEY `vendas_sem_rede_venda` (`venda_id`),
  CONSTRAINT `vendas_sem_rede_venda` FOREIGN KEY (`venda_id`) REFERENCES `vendas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

SET FOREIGN_KEY_CHECKS = 1;

CREATE VIEW `vw_clientes_top` AS select `c`.`id` AS `id`,`c`.`nome` AS `nome`,`c`.`telefone` AS `telefone`,count(distinct `v`.`id`) AS `total_compras`,sum(`v`.`total`) AS `total_gasto`,avg(`v`.`total`) AS `ticket_medio`,max(`v`.`data_venda`) AS `ultima_compra` from (`clientes` `c` left join `vendas` `v` on(((`c`.`id` = `v`.`cliente_id`) and (`v`.`status` = 'paga')))) group by `c`.`id`,`c`.`nome`,`c`.`telefone` having (`total_compras` > 0) order by `total_gasto` desc;

CREATE VIEW `vw_metodos_pagamento` AS select `pagamentos`.`metodo` AS `metodo`,count(0) AS `total_usos`,sum(`pagamentos`.`valor_pago`) AS `valor_total`,avg(`pagamentos`.`valor_pago`) AS `valor_medio` from `pagamentos` group by `pagamentos`.`metodo` order by `valor_total` desc;

CREATE VIEW `vw_produtos_mais_vendidos` AS select `p`.`id` AS `id`,`p`.`nome` AS `nome`,sum(`iv`.`quantidade`) AS `total_vendido`,sum(`iv`.`subtotal`) AS `faturamento_total`,count(distinct `iv`.`venda_id`) AS `vezes_vendido` from ((`itens_venda` `iv` join `produtos` `p` on((`iv`.`produto_id` = `p`.`id`))) join `vendas` `v` on((`iv`.`venda_id` = `v`.`id`))) where (`v`.`status` = 'paga') group by `p`.`id`,`p`.`nome` order by `total_vendido` desc;

CREATE VIEW `vw_resumo_mensal` AS select date_format(`vendas`.`data_venda`,'%Y-%m') AS `mes`,count(0) AS `total_vendas`,sum(`vendas`.`total`) AS `faturamento`,avg(`vendas`.`total`) AS `ticket_medio`,count(distinct `vendas`.`cliente_id`) AS `clientes_unicos` from `vendas` where (`vendas`.`status` = 'paga') group by date_format(`vendas`.`data_venda`,'%Y-%m') order by `mes` desc;

CREATE VIEW `vw_vendas_diarias` AS select cast(`v`.`data_venda` as date) AS `data`,count(distinct `v`.`id`) AS `total_vendas`,sum(`v`.`total`) AS `faturamento`,count(distinct `v`.`cliente_id`) AS `clientes_unicos`,avg(`v`.`total`) AS `ticket_medio` from `vendas` `v` where (`v`.`status` = 'paga') group by cast(`v`.`data_venda` as date);

-- dados de que o sistema precisa para funcionar

INSERT INTO niveis_acesso (id, nome, descricao) VALUES
(1, 'admin', 'acesso total ao sistema'),
(2, 'gerente', 'gestão de produtos, vendas e relatórios'),
(3, 'caixa', 'apenas vendas e caixa'),
(4, 'operador', 'apenas consultas básicas');

INSERT INTO permissoes (nivel_acesso_id, modulo, acao, permitido) VALUES
(1, 'produtos', 'ver', 1),
(1, 'produtos', 'criar', 1),
(1, 'produtos', 'editar', 1),
(1, 'produtos', 'eliminar', 1),
(1, 'vendas', 'ver', 1),
(1, 'vendas', 'criar', 1),
(1, 'vendas', 'cancelar', 1),
(1, 'caixa', 'ver', 1),
(1, 'caixa', 'abrir', 1),
(1, 'caixa', 'fechar', 1),
(1, 'clientes', 'ver', 1),
(1, 'clientes', 'criar', 1),
(1, 'clientes', 'editar', 1),
(1, 'clientes', 'eliminar', 1),
(1, 'relatorios', 'ver', 1),
(1, 'usuarios', 'gerir', 1),
(2, 'produtos', 'ver', 1),
(2, 'produtos', 'criar', 1),
(2, 'produtos', 'editar', 1),
(2, 'produtos', 'eliminar', 1),
(2, 'vendas', 'ver', 1),
(2, 'vendas', 'criar', 1),
(2, 'vendas', 'cancelar', 1),
(2, 'caixa', 'ver', 1),
(2, 'caixa', 'abrir', 1),
(2, 'caixa', 'fechar', 1),
(2, 'clientes', 'ver', 1),
(2, 'clientes', 'criar', 1),
(2, 'clientes', 'editar', 1),
(2, 'clientes', 'eliminar', 1),
(2, 'relatorios', 'ver', 1),
(2, 'usuarios', 'gerir', 0),
(3, 'produtos', 'ver', 1),
(3, 'produtos', 'criar', 0),
(3, 'produtos', 'editar', 0),
(3, 'produtos', 'eliminar', 0),
(3, 'vendas', 'ver', 1),
(3, 'vendas', 'criar', 1),
(3, 'vendas', 'cancelar', 0),
(3, 'caixa', 'ver', 1),
(3, 'caixa', 'abrir', 1),
(3, 'caixa', 'fechar', 1),
(3, 'clientes', 'ver', 1),
(3, 'clientes', 'criar', 1),
(3, 'clientes', 'editar', 1),
(3, 'clientes', 'eliminar', 0),
(3, 'relatorios', 'ver', 0),
(3, 'usuarios', 'gerir', 0),
(4, 'produtos', 'ver', 1),
(4, 'produtos', 'criar', 0),
(4, 'produtos', 'editar', 0),
(4, 'produtos', 'eliminar', 0),
(4, 'vendas', 'ver', 1),
(4, 'vendas', 'criar', 0),
(4, 'vendas', 'cancelar', 0),
(4, 'caixa', 'ver', 1),
(4, 'caixa', 'abrir', 0),
(4, 'caixa', 'fechar', 0),
(4, 'clientes', 'ver', 1),
(4, 'clientes', 'criar', 0),
(4, 'clientes', 'editar', 0),
(4, 'clientes', 'eliminar', 0),
(4, 'relatorios', 'ver', 0),
(4, 'usuarios', 'gerir', 0);

-- dados da loja, mudam-se depois em configuracoes
INSERT INTO configuracoes_loja (id, nome, endereco, telefone, nif, slogan, metodos)
VALUES (1, 'Supermercado', '', '', '', '', 'dinheiro,cartao,multicaixa,transferencia');

-- conversa onde entram todas as contas
INSERT INTO conversas (nome, todos) VALUES ('Toda a loja', 1);
