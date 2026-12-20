-- contas novas ficam com o nivel operador (4) e nao admin (1)
alter table usuarios alter column nivel_acesso_id set default 4;
