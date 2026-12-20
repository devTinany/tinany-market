set names utf8mb4;

-- idioma do ecra e dos recibos das vendas de cada conta
ALTER TABLE configuracoes_usuario ADD COLUMN idioma ENUM('pt', 'en', 'fr') NOT NULL DEFAULT 'pt';
