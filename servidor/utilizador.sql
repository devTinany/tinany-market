-- cria a base da loja e um utilizador que so mexe nela
-- correr uma vez no servidor, com o root: sudo mysql < utilizador.sql
-- antes, trocar a senha
CREATE DATABASE IF NOT EXISTS mercado CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'loja'@'localhost' IDENTIFIED BY 'TROCAR_ESTA_SENHA';
GRANT ALL PRIVILEGES ON mercado.* TO 'loja'@'localhost';
