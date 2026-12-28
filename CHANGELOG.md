# Histórico de versões

## Por lançar

- Desenho próprio para telemóvel em todas as páginas, com menu em baixo
- Leitura do código de barras com a câmara do telemóvel, a vender e ao criar um produto, também no iPhone
- Vender sem internet: as vendas ficam no aparelho e são enviadas quando a ligação voltar
- Devolver só alguns produtos de uma venda
- Datas de validade, com aviso 7 dias antes
- Importar e exportar os produtos em Excel
- Testes automáticos do site num navegador
- Recuperação de senha com um código de 6 números, em vez de um link
- Corrigido: as conversas do chat não abriam em inglês e francês
- Corrigido: ao fechar uma janela aberta por cima de outra, fechavam as duas

## 1.0.0, de 23/12/2026

Primeira versão completa do Tinany Market, um sistema de ponto de venda para supermercados.

### Loja
- Vendas com carrinho, descontos e pagamento dividido (dinheiro, cartão, transferência, Multicaixa Express)
- Leitura de código de barras com leitores USB ou Bluetooth
- Stock com entradas, saídas, ajustes e avisos de stock baixo
- Previsão de stock: quantos dias cada produto ainda dura e quanto comprar
- Abertura e fecho de caixa com movimentos e resumo
- Clientes com histórico de compras, fornecedores, categorias, encomendas e promoções
- Recibos em PDF e impressora térmica de 80 ou 58 mm, com IVA por produto
- Painel e relatórios com gráficos, com o painel a atualizar-se sozinho a cada venda
- Português, inglês e francês
- Mensagens aos clientes pelo WhatsApp e chat interno da equipa

### Contas e controlo
- Níveis de acesso (admin, gerente, caixa, operador) confirmados no servidor em todas as rotas
- Auditoria de preços, stock, contas, permissões e caixa, com o valor de antes e o de depois
- Uma venda enviada duas vezes (rede lenta, duplo clique) só fica gravada uma vez
- Cópias de segurança automáticas da base de dados

### Segurança
- Senhas com bcrypt, mínimo de 8 caracteres, e bloqueio do login após 5 tentativas
- Sessões de 1 hora que se podem terminar, tokens só com HS256
- Recuperação de senha por email com códigos de uso único
- Content-Security-Policy e cabeçalhos de segurança no site e na API
- Limite de pedidos por IP e de tamanho dos pedidos
- Ficheiros confirmados pelo conteúdo, com nome aleatório e tamanho máximo
- Como avisar de uma falha: [SECURITY.md](SECURITY.md)

### Qualidade
- 198 testes automáticos (login, permissões, vendas, auditoria, segurança)
- Verificação no GitHub em cada envio: testes, lint, build, `npm audit`, CodeQL e arranque com Docker
- A loja inteira com um comando: `docker compose up`
- Documentação da API em `/docs` (OpenAPI), conferida pelos testes
- Demonstração online com dados inventados que voltam ao início todas as noites

## English

**1.0.0 (December 23, 2026)**: first complete release of Tinany Market, a point-of-sale system for supermarkets. It covers sales with barcode scanning and split payments, stock with forecasting, the cash register, customers, receipts, real-time dashboard, reports, three languages, role-based access, audit log and idempotent sales. It also ships a full security pass, 198 automated tests, CI with CodeQL, Docker and OpenAPI docs.
