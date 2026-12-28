# Tinany Market

[![Verificar](https://github.com/devTinany/tinany-market/actions/workflows/verificar.yml/badge.svg)](https://github.com/devTinany/tinany-market/actions/workflows/verificar.yml)

[English version](README.en.md)

Um sistema de ponto de venda para supermercados. Serve para vender, controlar o stock, abrir e fechar o caixa, acompanhar os clientes e ver os relatórios da loja. Funciona com leitores de código de barras e impressoras de recibos.

## Experimentar online

O sistema está a funcionar em [tinany-market.vercel.app](https://tinany-market.vercel.app). Basta carregar em "Entrar como visitante".

Os dados são inventados e voltam ao início todas as noites, por isso podes vender, abrir o caixa e mexer à vontade. O servidor é gratuito e adormece quando ninguém o usa, por isso a primeira entrada pode demorar até um minuto.

![Uma venda do princípio ao fim: escolher os produtos, cobrar e ver o painel atualizar-se sozinho](docs/screenshots/venda.gif)

Uma venda do princípio ao fim: escolher os produtos, cobrar, e o painel atualiza-se sozinho.

## O que o sistema faz

No caixa, a venda faz-se com um carrinho, com descontos e com o pagamento dividido entre dinheiro, cartão, transferência e Multicaixa Express. Os produtos entram pelo leitor de código de barras, USB ou Bluetooth, pela câmara do telemóvel, ou escolhem-se no ecrã. No fim sai o recibo em PDF ou na impressora térmica de 80 ou 58 mm, com o IVA de cada produto. Se o cliente devolver só uma parte, devolvem-se esses produtos sem cancelar a venda.

Se a internet falhar, continua-se a vender. As vendas ficam guardadas no aparelho e são enviadas quando a ligação voltar, sem nunca entrarem duas vezes.

O stock regista entradas, saídas e ajustes, e avisa quando um produto está a acabar. Cada entrada pode levar a data de validade, e o que está a passar do prazo aparece nos avisos 7 dias antes. Os produtos podem ser importados e exportados em Excel. Há também uma previsão que diz quantos dias cada produto ainda dura e quanto convém comprar.

O caixa abre e fecha com o registo de todos os movimentos. Há fichas de clientes com o histórico de compras, fornecedores, categorias, encomendas e promoções.

O painel mostra a receita, o lucro e as vendas, e atualiza-se sozinho a cada venda. Os relatórios têm gráficos por período e por método de pagamento.

Cada pessoa entra com a sua conta, com um nível de acesso: admin, gerente, caixa ou operador. Fica registado quem mudou preços, stock, contas, permissões ou o caixa, com o valor de antes e o de depois. O login bloqueia depois de 5 tentativas erradas e a senha recupera-se com um código de 6 números enviado por email.

No telemóvel o sistema tem um desenho próprio, com o menu em baixo e tudo o que existe no computador.

O sistema está em português, inglês e francês, e o recibo sai na língua de quem vende. Tem ainda mensagens aos clientes pelo WhatsApp, um chat interno da equipa e cópias de segurança automáticas da base de dados.

## Imagens

| | |
|---|---|
| ![Painel com a receita, o lucro e as vendas do dia](docs/screenshots/painel.png) | ![Carrinho com os produtos e o total](docs/screenshots/carrinho.png) |
| O painel, que se atualiza a cada venda | O carrinho, com produtos por categoria ou por código de barras |
| ![Fatura paga com os produtos e o pagamento](docs/screenshots/recibo.png) | ![Previsão de stock com os dias até acabar e quanto comprar](docs/screenshots/previsao.png) |
| A fatura, com o recibo para imprimir ou descarregar | A previsão de stock: quando acaba e quanto comprar |
| ![Relatórios de vendas com gráficos](docs/screenshots/relatorios.png) | ![Registo de auditoria com o valor de antes e de depois](docs/screenshots/auditoria.png) |
| Os relatórios por período e método de pagamento | A auditoria: quem mudou o quê, com o antes e o depois |
| ![Documentação da API em Swagger](docs/screenshots/api.png) | |
| A documentação da API, onde se experimenta cada rota | |

## Tecnologias

O site é feito com Next.js 16, React 19 e Tailwind CSS 4, com os gráficos em Recharts. A API é feita em Node.js 24 com Express 5, e usa JWT para as sessões, bcrypt para as senhas, Nodemailer para os emails e PDFKit para os recibos. A base de dados é MySQL 8.

Para alojar num servidor próprio há modelos de Nginx e systemd na pasta `servidor/`. A demonstração online usa a Vercel para o site, o Render para a API e a TiDB Cloud para a base de dados.

## Como correr no teu computador

### Com Docker

É o caminho mais rápido: só precisas do Docker. Este comando liga a base de dados, a API e o site, já com dados de demonstração.

```bash
git clone https://github.com/devTinany/tinany-market.git
cd tinany-market
docker compose up --build
```

Depois abre http://localhost:4001 e entra com o email visitante@tinany.test e a senha visitante2026. Para desligar, usa `docker compose down`. Se juntares `-v`, a base de dados também é apagada.

### Sem Docker

Precisas do Node.js 24 e do MySQL 8.

```bash
git clone https://github.com/devTinany/tinany-market.git
cd tinany-market

# API
cd backend
cp ../servidor/env.exemplo .env   # preenche os valores
npm install
mysql -u root -p -e "create database mercado character set utf8mb4"
mysql -u root -p mercado < database/esquema.sql   # cria as tabelas
npm run criar-admin                # cria a primeira conta
npm start                          # http://localhost:3000

# Site
cd ../frontend
npm install
npm run dev -- -p 3001             # http://localhost:3001
```

## Documentação da API

Todas as rotas da API estão descritas numa página onde se podem experimentar no navegador. Lá vês o que cada rota recebe, o que devolve e quem a pode usar.

A página online está em https://tinany-market-api.onrender.com/docs. No teu computador fica em http://localhost:3000/docs, ou em http://localhost:4000/docs se usares o Docker.

Para experimentar, abre a rota de login, carrega em "Try it out" e depois em "Execute". A conta de visita já vem escrita. Copia o token que aparece e cola-o em "Authorize". Há um teste que garante que nenhuma rota nova fica de fora desta página.

## Testes

Os testes usam uma base de dados só para eles, criada do zero em cada corrida, por isso a base normal nunca é tocada.

```bash
cd backend
npm test
```

São 244 testes, divididos assim:

| Grupo | Testes | O que confirmam |
|---|---|---|
| Segurança | 145 | Cada rota privada recusa pedidos sem sessão; tokens falsificados, SQL e ficheiros maliciosos e pedidos a mais são travados |
| Previsão de stock | 13 | A média de vendas, os dias até acabar e quanto comprar, com mais peso na última semana |
| Auditoria | 10 | Cada mudança fica registada com o antes e o depois, sem nunca guardar senhas |
| Recuperação de senha | 10 | O código do email serve uma vez, tem prazo e deixa de servir depois de várias tentativas erradas |
| Devoluções | 8 | O dinheiro, o stock, o IVA e os pontos ficam certos quando o cliente devolve só uma parte |
| Idempotência | 8 | A mesma venda enviada duas vezes, mesmo ao mesmo tempo, só fica gravada uma vez |
| Login | 8 | Entrar, sair e a conta travada depois de 5 tentativas erradas |
| Tempo real | 7 | O painel é avisado a cada venda, sem receber os dados da venda |
| Validades | 7 | Sai primeiro o que acaba mais cedo e o aviso aparece a tempo |
| Vendas sem internet | 7 | Cada venda entra uma só vez, com a hora e o preço certos |
| Importar produtos | 6 | Uma linha errada não estraga as outras e o stock que já existe não muda |
| Permissões | 6 | Cada nível de acesso só faz o que pode, e as tentativas negadas ficam registadas |
| Vendas | 5 | Nunca se vende mais do que há em stock e uma venda nunca fica gravada a meio |
| Documentação | 4 | Todas as rotas da API estão no Swagger, e só essas |

Há mais 7 testes que abrem o site num navegador e o usam como uma pessoa: entrar, vender, devolver, importar um ficheiro, ler um código com a câmara e vender com a internet desligada.

```bash
cd frontend
NEXT_PUBLIC_API_URL=http://localhost:3100 npm run build
npm run e2e
```

Usam o Edge no Windows. Noutros sistemas corre primeiro `npx playwright install chromium`. No PowerShell a primeira variável escreve-se `$env:NEXT_PUBLIC_API_URL="http://localhost:3100"`, numa linha à parte.

Os testes correm também no GitHub a cada envio. Na mesma verificação, o site é compilado e revisto, as bibliotecas são procuradas por falhas conhecidas, o CodeQL analisa o código e a loja inteira arranca com o Docker.

## Dados de demonstração

O projeto traz dados inventados para ver tudo a funcionar: dois anos de vendas, 54 produtos, clientes, encomendas, promoções e contas de vários níveis.

```bash
cd backend
npm run demonstracao   # apaga os dados da base e carrega os de demonstração
```

Depois entra com a conta de visita: visitante@tinany.test, senha visitante2026.

## Variáveis de ambiente

| Variável | Para que serve |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_DATABASE` | Ligação ao MySQL |
| `DB_SSL` | `1` para bases na nuvem que só aceitam ligações cifradas |
| `DB_CHAVE_PUBLICA` | `1` só quando a base está na mesma rede fechada e a ligação não é cifrada (o Docker já liga isto) |
| `JWT_SECRET` | Chave para assinar as sessões |
| `FRONTEND_URL` | Endereço do site, o único autorizado a usar a API |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Envio dos emails de recuperação de senha |
| `BREVO_API_KEY` | Envia os emails pela API do Brevo, para servidores que bloqueiam o SMTP |
| `COPIAS_EXTRA` | Pasta extra para guardar as cópias de segurança |
| `PROXY` | `1` quando a API está atrás de um proxy (o nginx, por exemplo), para contar os pedidos pelo IP verdadeiro |
| `LIMITE_PEDIDOS` | Pedidos por minuto que cada IP pode fazer (600 se não disseres nada) |
| `DEMO`, `DEMO_VISITA`, `DEMO_SENHA` | Modo de demonstração: repõe os dados todas as noites e define a conta de visita e a senha das outras contas |
| `DEMO_DONO`, `DEMO_DONO_NOME` | Conta de admin do dono na demonstração, que guarda a sua senha de uma noite para a outra |
| `NEXT_PUBLIC_API_URL` | Endereço da API, usado pelo site |
| `NEXT_PUBLIC_DEMO_EMAIL`, `NEXT_PUBLIC_DEMO_SENHA` | Mostram o botão "Entrar como visitante" no login |

## Pastas

```
backend/    API, regras de negócio e acesso à base de dados
  routes/     rotas por módulo
  servicos/   regras de negócio
  database/   ligação, esquema.sql, dados de demonstração e migrações SQL
  scripts/    criar admin, nova senha, ligar email, restaurar cópias, gerar esquema, demonstração
frontend/   site (Next.js)
servidor/   modelos para alojar o sistema num servidor Linux
```

## Como resolvi algumas coisas

O login bloqueia depois de 5 tentativas erradas na mesma conta, ou de 50 vindas do mesmo IP, durante 15 minutos. Assim trava-se quem tenta adivinhar senhas sem bloquear os outros utilizadores. Outros sites também não conseguem usar a API a partir do navegador, porque ela só aceita o endereço do site.

O leitor de código de barras funciona como um teclado. Não precisa de drivers e serve qualquer leitor barato.

Cada venda é gravada numa transação: se um passo falhar, o stock, a venda e o caixa voltam ao que estavam. Além disso, cada pedido de venda leva uma chave única. Se a internet falhar e o caixa carregar outra vez, o servidor devolve a venda que já tinha gravado, em vez de a gravar duas vezes e tirar o stock em dobro.

O painel atualiza-se em tempo real. Quando há uma venda ou o stock muda, o servidor avisa os ecrãs abertos, e cada ecrã volta a pedir os números com as suas próprias permissões. O aviso não leva dados, por isso ninguém vê o que não pode. Se a ligação cair, volta a ligar sozinha.

A previsão de stock não é uma caixa preta. Usa a média de vendas por dia dos últimos 28 dias, com mais peso na última semana, e daí calcula em quantos dias o produto acaba e quanto comprar sem descer do stock mínimo. As vendas canceladas não contam, e cada previsão diz se é de confiança alta, média ou baixa.

Pelo sistema, o registo de auditoria só se pode ler: ninguém o apaga nem o altera. Guarda quem fez cada mudança, o valor de antes e o de depois, mas nunca as senhas.

Cada venda guarda o preço de custo daquele momento, para o lucro nos relatórios não mudar quando o custo do produto muda.

No modo de demonstração, os dados voltam ao início todas as noites, com as datas acertadas ao dia de hoje. A conta de visita não pode mexer em contas, senhas nem cópias de segurança.

## Segurança

As senhas são guardadas com bcrypt e as sessões duram uma hora e podem ser terminadas a qualquer momento. As permissões são confirmadas no servidor em todas as rotas, e há um teste que pede cada rota privada sem sessão para garantir que nenhuma fica aberta.

As consultas à base de dados usam sempre parâmetros, os ficheiros enviados são confirmados pelo conteúdo e cada IP tem um limite de pedidos. O site e a API enviam regras de segurança ao navegador, como a Content-Security-Policy. No GitHub, o código e as bibliotecas são analisados a cada envio.

O que está feito e como avisar de uma falha em privado está explicado no [SECURITY.md](SECURITY.md).

## Versões

A versão atual é a 1.0.0. O que mudou em cada versão está no [CHANGELOG.md](CHANGELOG.md).

## O que quero fazer a seguir

Quero pôr o sistema a funcionar numa loja real, num servidor próprio com domínio e HTTPS, e permitir entrar com a conta Google.

## Autor

Garciano Tinany, programador full-stack.

[LinkedIn](https://www.linkedin.com/in/garciano-tinany-03b624430/) · [Email](mailto:devtinany@gmail.com)
