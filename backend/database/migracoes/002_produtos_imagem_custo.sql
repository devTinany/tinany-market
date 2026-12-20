-- imagem e preco de custo dos produtos, imagem das categorias
alter table produtos
    modify nome varchar(150) not null,
    add column preco_custo decimal(10,2) null after preco,
    add column imagem varchar(255) null;

alter table categorias add column imagem varchar(255) null;
