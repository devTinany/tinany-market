set names utf8mb4;

-- texto e nao numero, porque pode comecar por zero ou ter letras
ALTER TABLE produtos ADD COLUMN codigo_barras VARCHAR(30) NULL UNIQUE AFTER nome;
