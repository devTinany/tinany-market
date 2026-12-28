# Tinany Market

[![Verificar](https://github.com/devTinany/tinany-market/actions/workflows/verificar.yml/badge.svg)](https://github.com/devTinany/tinany-market/actions/workflows/verificar.yml)

[Versão em português](README.md)

A point of sale system for supermarkets. It handles sales, stock, opening and closing the cash register, customers and the store's reports. It works with barcode scanners and receipt printers.

## Try it online

The system is running at [tinany-market.vercel.app](https://tinany-market.vercel.app). Just click "Entrar como visitante" (sign in as a visitor).

The data is made up and goes back to the start every night, so feel free to make sales, open the cash register and change anything. The server is free and sleeps when nobody uses it, so the first sign-in can take up to a minute.

![A sale from start to finish: picking the products, charging and the dashboard updating by itself](docs/screenshots/venda.gif)

A sale from start to finish: picking the products, charging, and the dashboard updates by itself.

## What it does

At the till, a sale goes through a cart, with discounts and payment split between cash, card, bank transfer and Multicaixa Express. Products come in through a USB or Bluetooth barcode scanner, through the phone camera, or are picked on the screen. At the end the receipt comes out as a PDF or on an 80 or 58 mm thermal printer, with the VAT of each product. If the customer returns only part of it, those products are returned without cancelling the sale.

If the internet fails, selling goes on. The sales are kept on the device and sent when the connection is back, and never go in twice.

Stock keeps track of entries, exits and adjustments, and warns when a product is running low. Each entry can carry an expiry date, and whatever is about to expire shows up in the alerts 7 days before. Products can be imported from and exported to Excel. There is also a forecast that says how many days each product will last and how much is worth buying.

The cash register opens and closes with every movement recorded. There are customer profiles with their purchase history, suppliers, categories, orders and promotions.

The dashboard shows revenue, profit and sales, and updates by itself on every sale. The reports have charts by period and by payment method.

Everyone signs in with their own account, with an access level: admin, manager, cashier or operator. The system records who changed prices, stock, accounts, permissions or the cash register, with the value before and after. Login locks after 5 wrong attempts and passwords can be recovered with a 6-digit code sent by email.

On phones the system has its own layout, with the menu at the bottom and everything the desktop version has.

The system is in Portuguese, English and French, and the receipt comes out in the seller's language. It also has WhatsApp messages to customers, an internal team chat and automatic database backups.

## Screenshots

| | |
|---|---|
| ![Dashboard with the day's revenue, profit and sales](docs/screenshots/painel.png) | ![Cart with the products and the total](docs/screenshots/carrinho.png) |
| The dashboard, updating on every sale | The cart, with products by category or by barcode |
| ![Paid invoice with the products and the payment](docs/screenshots/recibo.png) | ![Stock forecast with the days until it runs out and how much to buy](docs/screenshots/previsao.png) |
| The invoice, with a receipt to print or download | The stock forecast: when it runs out and how much to buy |
| ![Sales reports with charts](docs/screenshots/relatorios.png) | ![Audit log with the value before and after](docs/screenshots/auditoria.png) |
| Reports by period and payment method | The audit log: who changed what, with before and after |
| ![API documentation in Swagger](docs/screenshots/api.png) | |
| The API documentation, where every route can be tried | |

## Technologies

The site is built with Next.js 16, React 19 and Tailwind CSS 4, with charts in Recharts. The API is built with Node.js 24 and Express 5, using JWT for sessions, bcrypt for passwords, Nodemailer for emails and PDFKit for receipts. The database is MySQL 8.

To host it on your own server there are Nginx and systemd templates in the `servidor/` folder. The online demo uses Vercel for the site, Render for the API and TiDB Cloud for the database.

## Running it on your computer

### With Docker

This is the fastest way: you only need Docker. This command starts the database, the API and the site, already filled with demo data.

```bash
git clone https://github.com/devTinany/tinany-market.git
cd tinany-market
docker compose up --build
```

Then open http://localhost:4001 and sign in with the email visitante@tinany.test and the password visitante2026. To stop it, use `docker compose down`. Adding `-v` also deletes the database.

### Without Docker

You need Node.js 24 and MySQL 8.

```bash
git clone https://github.com/devTinany/tinany-market.git
cd tinany-market

# API
cd backend
cp ../servidor/env.exemplo .env   # fill in the values
npm install
mysql -u root -p -e "create database mercado character set utf8mb4"
mysql -u root -p mercado < database/esquema.sql   # creates the tables
npm run criar-admin                # creates the first account
npm start                          # http://localhost:3000

# Site
cd ../frontend
npm install
npm run dev -- -p 3001             # http://localhost:3001
```

## API documentation

Every API route is described on a page where you can try it in the browser. It shows what each route receives, what it returns and who can use it.

The online page is at https://tinany-market-api.onrender.com/docs. On your computer it is at http://localhost:3000/docs, or http://localhost:4000/docs if you use Docker.

To try it, open the login route, click "Try it out" and then "Execute". The visitor account is already filled in. Copy the token that comes back and paste it in "Authorize". A test makes sure no new route is left out of this page.

## Tests

The tests use a database of their own, created from scratch on every run, so the normal database is never touched.

```bash
cd backend
npm test
```

There are 244 tests, split like this:

| Group | Tests | What they check |
|---|---|---|
| Security | 145 | Every private route refuses requests without a session; forged tokens, malicious SQL and files, and too many requests are blocked |
| Stock forecast | 13 | The sales average, the days left and how much to buy, with more weight on the last week |
| Audit log | 10 | Every change is recorded with the value before and after, and passwords are never stored |
| Password recovery | 10 | The emailed code works once, expires and stops working after several wrong attempts |
| Returns | 8 | Cash, stock, VAT and points stay right when the customer returns only part of a sale |
| Idempotency | 8 | The same sale sent twice, even at the same time, is only saved once |
| Login | 8 | Logging in, logging out and the account locked after 5 wrong attempts |
| Real time | 7 | The dashboard is told about every sale, without receiving the sale's data |
| Expiry dates | 7 | What expires first goes out first and the alert shows up in time |
| Offline sales | 7 | Each sale goes in only once, with the right time and price |
| Product import | 6 | A wrong row does not spoil the others and existing stock does not change |
| Permissions | 6 | Each access level only does what it is allowed to, and denied attempts are recorded |
| Sales | 5 | Nothing is sold beyond the stock and a sale is never saved halfway |
| Documentation | 4 | Every API route is in Swagger, and only those |

Another 7 tests open the site in a browser and use it like a person would: logging in, selling, returning, importing a file, scanning a code with the camera and selling with the internet off.

```bash
cd frontend
NEXT_PUBLIC_API_URL=http://localhost:3100 npm run build
npm run e2e
```

They use Edge on Windows. On other systems run `npx playwright install chromium` first. In PowerShell the variable is set as `$env:NEXT_PUBLIC_API_URL="http://localhost:3100"`, on its own line.

The tests also run on GitHub on every push. In the same check, the site is built and linted, the libraries are checked for known flaws, CodeQL analyses the code and the whole store starts up with Docker.

## Demo data

The project ships with made-up data to see everything working: two years of sales, 54 products, customers, orders, promotions and accounts with different access levels.

```bash
cd backend
npm run demonstracao   # deletes the database data and loads the demo data
```

Then sign in with the visitor account: visitante@tinany.test, password visitante2026.

## Environment variables

| Variable | What it is for |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_DATABASE` | MySQL connection |
| `DB_SSL` | `1` for cloud databases that only accept encrypted connections |
| `DB_CHAVE_PUBLICA` | `1` only when the database is on the same closed network and the connection is not encrypted (Docker already sets it) |
| `JWT_SECRET` | Key used to sign sessions |
| `FRONTEND_URL` | Website address, the only one allowed to use the API |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Sending password recovery emails |
| `BREVO_API_KEY` | Sends the emails through the Brevo API, for servers that block SMTP |
| `COPIAS_EXTRA` | Extra folder to keep the backups |
| `PROXY` | `1` when the API is behind a proxy (nginx, for example), to count requests by the real IP |
| `LIMITE_PEDIDOS` | Requests per minute each IP can make (600 if not set) |
| `DEMO`, `DEMO_VISITA`, `DEMO_SENHA` | Demo mode: resets the data every night and sets the visitor account and the password of the other accounts |
| `DEMO_DONO`, `DEMO_DONO_NOME` | The owner's admin account on the demo, which keeps its password from one night to the next |
| `NEXT_PUBLIC_API_URL` | API address, used by the site |
| `NEXT_PUBLIC_DEMO_EMAIL`, `NEXT_PUBLIC_DEMO_SENHA` | Show the "Sign in as a visitor" button on the login page |

## Folders

```
backend/    API, business rules and database access
  routes/     routes per module
  servicos/   business rules
  database/   connection, esquema.sql, demo data and SQL migrations
  scripts/    create admin, new password, set up email, restore backups, generate schema, demo
frontend/   site (Next.js)
servidor/   templates to host the system on a Linux server
```

## How I solved some things

Login locks for 15 minutes after 5 wrong attempts on the same account, or 50 from the same IP. This stops people guessing passwords without locking out other users. Other websites also cannot use the API from the browser, because it only accepts the site's address.

The barcode scanner works as a keyboard. It needs no drivers and any cheap scanner will do.

Every sale is saved inside a transaction: if one step fails, the stock, the sale and the cash register go back to how they were. On top of that, each sale request carries a unique key. If the connection drops and the cashier clicks again, the server returns the sale it already saved, instead of saving it twice and taking the stock twice.

The dashboard updates in real time. When a sale happens or the stock changes, the server tells the open screens, and each screen asks for the numbers again with its own permissions. The notice carries no data, so nobody sees what they are not allowed to. If the connection drops, it reconnects by itself.

The stock forecast is not a black box. It uses the average daily sales of the last 28 days, with more weight on the last week, and from that works out how many days the product lasts and how much to buy without going below the minimum stock. Cancelled sales do not count, and each forecast says whether its confidence is high, medium or low.

Through the system, the audit log can only be read: nobody can delete or change it. It keeps who made each change and the value before and after, but never passwords.

Each sale keeps the cost price of that moment, so the profit in the reports does not change when a product's cost changes.

In demo mode, the data goes back to the start every night, with the dates moved to the current day. The visitor account cannot change accounts, passwords or backups.

## Security

Passwords are stored with bcrypt, and sessions last one hour and can be ended at any time. Permissions are checked on the server for every route, and a test requests every private route without a session to make sure none is left open.

Database queries always use parameters, uploaded files are checked by their content and each IP has a request limit. The site and the API send security rules to the browser, such as the Content-Security-Policy. On GitHub, the code and the libraries are analysed on every push.

What is in place, and how to report a flaw privately, is explained in [SECURITY.md](SECURITY.md).

## Versions

The current version is 1.0.0. What changed in each version is in [CHANGELOG.md](CHANGELOG.md).

## What I want to do next

I want to run the system in a real store, on its own server with a domain and HTTPS, and allow signing in with a Google account.

## Author

Garciano Tinany, full-stack developer.

[LinkedIn](https://www.linkedin.com/in/garciano-tinany-03b624430/) · [Email](mailto:devtinany@gmail.com)
