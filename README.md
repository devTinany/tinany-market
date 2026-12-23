# Tinany Market - Sistema de Ponto de Venda

[![Verificar](https://github.com/devTinany/tinany-market/actions/workflows/verificar.yml/badge.svg)](https://github.com/devTinany/tinany-market/actions/workflows/verificar.yml)

[English version](README.en.md)

Sistema web de gestão para supermercados: vendas, stock, caixa, clientes e relatórios, com leitor de código de barras e autenticação segura.

## Experimentar online

**[tinany-market.vercel.app](https://tinany-market.vercel.app)**: carrega em **Entrar como visitante**.

- Os dados são inventados e voltam ao início todas as noites, por isso podes vender, abrir caixa e mexer à vontade.
- O servidor grátis adormece quando ninguém o usa: a primeira entrada pode demorar até um minuto.

![Uma venda do princípio ao fim: escolher os produtos, cobrar e ver o painel atualizar-se sozinho](docs/screenshots/venda.gif)

*Uma venda do princípio ao fim: escolher os produtos, cobrar, e o painel atualiza-se sozinho.*

## Funcionalidades
- Vendas com carrinho, descontos e pagamento dividido (dinheiro, cartão, transferência, Multicaixa Express)
- Leitura de código de barras com leitores USB ou Bluetooth
- Controlo de stock com entradas, saídas, ajustes e avisos de stock baixo
- Previsão de stock: quantos dias cada produto ainda dura e quanto comprar
- Abertura e fecho de caixa com movimentos e resumo
- Clientes com ficha e histórico de compras, fornecedores e categorias
- Encomendas e promoções
- Dashboard e relatórios com gráficos, com o painel a atualizar-se sozinho a cada venda
- Recibos em PDF e impressora térmica de 80 ou 58 mm, com IVA por produto
- Português, inglês e francês, com o recibo no idioma de quem vende
- Mensagens aos clientes pelo WhatsApp e chat interno da equipa
- Contas com níveis de acesso (admin, gerente, caixa, operador)
- Auditoria: quem mudou preços, stock, contas, permissões ou o caixa, com o valor de antes e o de depois
- Login com bloqueio após 5 tentativas e recuperação de senha por email
- Cópias de segurança automáticas da base de dados

## Capturas
| | |
|---|---|
| ![Dashboard com a receita, o lucro e as vendas do dia](docs/screenshots/painel.png) | ![Carrinho com os produtos e o total](docs/screenshots/carrinho.png) |
| **Dashboard** a atualizar-se a cada venda | **Carrinho** com produtos por categoria ou código de barras |
| ![Fatura paga com os produtos e o pagamento](docs/screenshots/recibo.png) | ![Previsão de stock com os dias até acabar e quanto comprar](docs/screenshots/previsao.png) |
| **Fatura** com recibo para imprimir ou descarregar | **Previsão de stock**: quando acaba e quanto comprar |
| ![Relatórios de vendas com gráficos](docs/screenshots/relatorios.png) | ![Registo de auditoria com o valor de antes e de depois](docs/screenshots/auditoria.png) |
| **Relatórios** por período e método de pagamento | **Auditoria**: quem mudou o quê, com o antes e o depois |
| ![Documentação da API em Swagger](docs/screenshots/api.png) | |
| **Documentação da API** em `/docs`, para experimentar cada rota | |

## Tecnologias
- **Frontend:** Next.js 16, React 19, Tailwind CSS 4, Recharts
- **Backend:** Node.js 24, Express 5, JWT, bcrypt, Nodemailer, PDFKit
- **Base de dados:** MySQL 8
- **Servidor:** Nginx e systemd (modelos na pasta `servidor/`)
- **Demonstração online:** Vercel (frontend), Render (backend) e TiDB Cloud (base de dados compatível com MySQL)

## Como correr localmente

### Com Docker (o mais rápido)
Só precisas do Docker. Um comando liga a base, a API e o site, já com dados de demonstração:

```bash
git clone https://github.com/devTinany/tinany-market.git
cd tinany-market
docker compose up --build
```

Abre http://localhost:4001 e entra com `visitante@tinany.test` / `visitante2026`. Para desligar: `docker compose down` (com `-v` apaga também a base).

### Sem Docker
Precisas de Node.js 24 e MySQL 8.

```bash
git clone https://github.com/devTinany/tinany-market.git
cd tinany-market

# Backend
cd backend
cp ../servidor/env.exemplo .env   # preenche os valores
npm install
mysql -u root -p -e "create database mercado character set utf8mb4"
mysql -u root -p mercado < database/esquema.sql   # cria as tabelas
npm run criar-admin                # cria a primeira conta
npm start                          # http://localhost:3000

# Frontend
cd ../frontend
npm install
npm run dev -- -p 3001             # http://localhost:3001
```

## Documentação da API
Todas as rotas da API estão descritas numa página onde se podem experimentar no navegador: o que cada uma recebe, o que devolve e quem a pode usar.

- Online: https://tinany-market-api.onrender.com/docs
- No teu PC: http://localhost:3000/docs (ou http://localhost:4000/docs com Docker)

Para experimentar, abre `POST /login`, carrega em *Try it out* e *Execute* (a conta de visita já vem escrita), copia o `token` e cola-o em **Authorize**. Um teste garante que nenhuma rota nova fica de fora da documentação.

## Testes
Os testes usam uma base própria (`tinany_teste`), criada do zero em cada corrida, por isso a base normal não é tocada.

```bash
cd backend
npm test
```

Cobrem o login e as sessões, as permissões de cada nível de acesso, as vendas (stock, carrinho e a venda que não fica gravada a meio) e a segurança: cada rota privada pedida sem sessão, tokens falsificados, SQL e ficheiros maus, cabeçalhos e limite de pedidos. Correm também no GitHub em cada envio, junto com o lint e o build do frontend, o `npm audit`, a análise do CodeQL e um arranque completo com Docker.

## Experimentar com dados de demonstração
O projeto traz dados inventados para ver tudo a funcionar: vendas de dois anos, 54 produtos, clientes, encomendas, promoções e contas de vários níveis.

```bash
cd backend
npm run demonstracao   # apaga os dados da base e carrega os de demonstração
```

Depois entra com a conta de visita: `visitante@tinany.test` / `visitante2026`.

## Variáveis de ambiente
| Variável | Descrição |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_DATABASE` | Ligação ao MySQL |
| `DB_SSL` | `1` para bases na nuvem que só aceitam ligações cifradas |
| `DB_CHAVE_PUBLICA` | `1` só quando a base está na mesma rede fechada e a ligação não é cifrada (o Docker já liga isto) |
| `JWT_SECRET` | Chave para assinar as sessões |
| `FRONTEND_URL` | Endereço do site, o único autorizado a usar a API |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Envio de emails de recuperação de senha |
| `BREVO_API_KEY` | Envia os emails pela API do Brevo, para servidores que bloqueiam o SMTP |
| `COPIAS_EXTRA` | Pasta extra para guardar as cópias de segurança |
| `PROXY` | `1` quando a API está atrás de um proxy (nginx, por exemplo), para contar os pedidos pelo IP verdadeiro |
| `LIMITE_PEDIDOS` | Pedidos por minuto que cada IP pode fazer (por omissão 600) |
| `DEMO`, `DEMO_VISITA`, `DEMO_SENHA` | Site de demonstração: repõe os dados todas as noites, conta de visita e senha das outras contas |
| `DEMO_DONO`, `DEMO_DONO_NOME` | Conta admin do dono na demonstração, que fica de uma noite para a outra com a sua senha |
| `NEXT_PUBLIC_API_URL` | Endereço da API, no frontend |
| `NEXT_PUBLIC_DEMO_EMAIL`, `NEXT_PUBLIC_DEMO_SENHA` | Mostra o botão "Entrar como visitante" no login |

## Estrutura
```
backend/    API, regras de negócio e acesso à base de dados
  routes/     rotas por módulo
  servicos/   regras de negócio
  database/   ligação, esquema.sql, dados de demonstração e migrações SQL
  scripts/    criar admin, nova senha, ligar email, restaurar cópias, gerar esquema, demonstração
frontend/   Interface web (Next.js)
servidor/   Modelos para alojar o sistema num servidor Linux
```

## Decisões técnicas
- **Bloqueio de login por conta e por IP:** 5 tentativas por conta e 50 por IP em 15 minutos, para travar ataques de força bruta sem bloquear outros utilizadores.
- **CORS restrito ao domínio do site**, para que outros sites não usem a API.
- **Leitor de código de barras como teclado**, sem drivers e compatível com qualquer leitor barato.
- **Vendas dentro de transações:** se um passo falhar, o stock, a venda e o caixa voltam ao que estavam.
- **Vendas e pagamentos que não se repetem (idempotência):** cada pedido leva uma chave única no cabeçalho `Idempotency-Key`. Se a internet falhar e o caixa carregar outra vez, o servidor devolve a venda que já gravou, em vez de a gravar duas vezes e tirar o stock em dobro.
- **Painel em tempo real com server-sent events:** o servidor avisa os ecrãs abertos de que houve uma venda ou mudou o stock, e cada ecrã volta a pedir os números com as suas permissões. O aviso não leva dados, por isso ninguém vê o que não pode. Se a ligação cair, volta a ligar sozinha.
- **Previsão de stock sem caixa preta:** a média de vendas por dia dos últimos 28 dias, com mais peso na última semana. Daí sai em quantos dias o produto acaba e quanto comprar para os dias escolhidos sem descer do stock mínimo. As vendas canceladas não contam e cada previsão diz se é de confiança alta, média ou baixa.
- **Registo de auditoria só de leitura:** cada mudança de preço, stock, conta, permissão ou caixa fica com quem a fez, o valor de antes e o de depois. As senhas nunca entram no registo.
- **Custo guardado em cada venda**, para o lucro dos relatórios não mudar quando o preço de custo muda.
- **Modo de demonstração:** os dados voltam ao início todas as noites, com as datas acertadas ao dia de hoje, e a conta de visita não pode mexer em contas, senhas nem cópias de segurança.

## Segurança
O que está feito e como avisar de uma falha sem a tornar pública: [SECURITY.md](SECURITY.md).

- Senhas com bcrypt, sessões de 1 hora que se podem terminar e tokens só com HS256.
- Permissões confirmadas no servidor em todas as rotas, e um teste que pede cada rota privada sem sessão.
- SQL sempre com parâmetros, ficheiros confirmados pelo conteúdo e limite de pedidos por IP.
- Content-Security-Policy e cabeçalhos de segurança no site e na API.
- `npm audit`, CodeQL e Dependabot no GitHub.

## Próximos passos
- [ ] Pôr a loja real a funcionar num servidor próprio, com domínio e HTTPS
- [ ] Login com conta Google

## Autor
**Garciano Tinany** - Full-Stack Developer

[LinkedIn](https://www.linkedin.com/in/garciano-tinany-03b624430/) · [Email](mailto:devtinany@gmail.com)
