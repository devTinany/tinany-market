# Tinany Market - Point of Sale System

[![Verificar](https://github.com/devTinany/tinany-market/actions/workflows/verificar.yml/badge.svg)](https://github.com/devTinany/tinany-market/actions/workflows/verificar.yml)

[Versão em português](README.md)

Web management system for supermarkets: sales, stock, cash register, customers and reports, with barcode scanner support and secure authentication.

## Try it online

**[tinany-market.vercel.app](https://tinany-market.vercel.app)**: click **Entrar como visitante** (sign in as a visitor).

- The data is made up and goes back to the start every night, so feel free to make sales, open the cash register and change anything.
- The free server sleeps when nobody uses it: the first sign-in can take up to a minute.

![A sale from start to finish: picking the products, charging and the dashboard updating by itself](docs/screenshots/venda.gif)

*A sale from start to finish: picking the products, charging, and the dashboard updates by itself.*

## Features
- Sales with cart, discounts and split payment (cash, card, bank transfer, Multicaixa Express)
- Barcode reading with USB or Bluetooth scanners
- Stock control with entries, exits, adjustments and low stock alerts
- Stock forecast: how many days each product still lasts and how much to buy
- Opening and closing the cash register, with movements and summary
- Customers with profile and purchase history, suppliers and categories
- Orders and promotions
- Dashboard and reports with charts, with the dashboard updating by itself on every sale
- PDF receipts and 80 or 58 mm thermal printers, with VAT per product
- Portuguese, English and French, with the receipt in the seller's language
- Messages to customers through WhatsApp and internal team chat
- Accounts with access levels (admin, manager, cashier, operator)
- Audit log: who changed prices, stock, accounts, permissions or the cash register, with the value before and after
- Login locked after 5 attempts and password recovery by email
- Automatic database backups

## Screenshots
| | |
|---|---|
| ![Dashboard with the day's revenue, profit and sales](docs/screenshots/painel.png) | ![Cart with the products and the total](docs/screenshots/carrinho.png) |
| **Dashboard** updating on every sale | **Cart** with products by category or barcode |
| ![Paid invoice with the products and the payment](docs/screenshots/recibo.png) | ![Stock forecast with the days until it runs out and how much to buy](docs/screenshots/previsao.png) |
| **Invoice** with a receipt to print or download | **Stock forecast**: when it runs out and how much to buy |
| ![Sales reports with charts](docs/screenshots/relatorios.png) | ![Audit log with the value before and after](docs/screenshots/auditoria.png) |
| **Reports** by period and payment method | **Audit log**: who changed what, with before and after |
| ![API documentation in Swagger](docs/screenshots/api.png) | |
| **API documentation** at `/docs`, to try every route | |

## Technologies
- **Frontend:** Next.js 16, React 19, Tailwind CSS 4, Recharts
- **Backend:** Node.js 24, Express 5, JWT, bcrypt, Nodemailer, PDFKit
- **Database:** MySQL 8
- **Server:** Nginx and systemd (templates in the `servidor/` folder)
- **Online demo:** Vercel (frontend), Render (backend) and TiDB Cloud (MySQL-compatible database)

## Running locally

### With Docker (fastest)
You only need Docker. One command starts the database, the API and the site, already filled with demo data:

```bash
git clone https://github.com/devTinany/tinany-market.git
cd tinany-market
docker compose up --build
```

Open http://localhost:4001 and sign in with `visitante@tinany.test` / `visitante2026`. To stop: `docker compose down` (add `-v` to also delete the database).

### Without Docker
You need Node.js 24 and MySQL 8.

```bash
git clone https://github.com/devTinany/tinany-market.git
cd tinany-market

# Backend
cd backend
cp ../servidor/env.exemplo .env   # fill in the values
npm install
mysql -u root -p -e "create database mercado character set utf8mb4"
mysql -u root -p mercado < database/esquema.sql   # creates the tables
npm run criar-admin                # creates the first account
npm start                          # http://localhost:3000

# Frontend
cd ../frontend
npm install
npm run dev -- -p 3001             # http://localhost:3001
```

## API documentation
Every API route is described on a page where you can try it in the browser: what it receives, what it returns and who can use it.

- Online: https://tinany-market-api.onrender.com/docs
- Locally: http://localhost:3000/docs (or http://localhost:4000/docs with Docker)

To try it, open `POST /login`, click *Try it out* and *Execute* (the demo account is already filled in), copy the `token` and paste it in **Authorize**. A test makes sure no new route is left out of the documentation.

## Tests
The tests use their own database (`tinany_teste`), created from scratch on every run, so the normal database is never touched.

```bash
cd backend
npm test
```

They cover login and sessions, the permissions of each access level, sales (stock, cart and a sale that is never half saved) and security: every private route requested without a session, forged tokens, bad SQL and files, headers and the rate limit. They also run on GitHub on every push, together with the frontend lint and build, `npm audit`, CodeQL analysis and a full Docker start.

## Try it with demo data
The project ships with made-up data to see everything working: two years of sales, 54 products, customers, orders, promotions and accounts with different access levels.

```bash
cd backend
npm run demonstracao   # deletes the database data and loads the demo data
```

Then sign in with the visitor account: `visitante@tinany.test` / `visitante2026`.

## Environment variables
| Variable | Description |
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
| `LIMITE_PEDIDOS` | Requests per minute each IP can make (600 by default) |
| `DEMO`, `DEMO_VISITA`, `DEMO_SENHA` | Demo site: resets the data every night, visitor account and password of the other accounts |
| `DEMO_DONO`, `DEMO_DONO_NOME` | Owner admin account on the demo, kept from one night to the next with its own password |
| `NEXT_PUBLIC_API_URL` | API address, in the frontend |
| `NEXT_PUBLIC_DEMO_EMAIL`, `NEXT_PUBLIC_DEMO_SENHA` | Shows the "Sign in as a visitor" button on the login page |

## Structure
```
backend/    API, business rules and database access
  routes/     routes per module
  servicos/   business rules
  database/   connection, esquema.sql, demo data and SQL migrations
  scripts/    create admin, new password, set up email, restore backups, generate schema, demo
frontend/   Web interface (Next.js)
servidor/   Templates to host the system on a Linux server
```

## Technical decisions
- **Login lockout per account and per IP:** 5 attempts per account and 50 per IP within 15 minutes, to stop brute force attacks without locking out other users.
- **CORS restricted to the site's domain**, so other websites cannot use the API.
- **Barcode scanner works as a keyboard**, with no drivers and compatible with any cheap scanner.
- **Sales run inside transactions:** if one step fails, the stock, the sale and the cash register go back to how they were.
- **Sales and payments that are never repeated (idempotency):** each request carries a unique key in the `Idempotency-Key` header. If the connection drops and the cashier clicks again, the server returns the sale it already saved, instead of saving it twice and taking the stock twice.
- **Real-time dashboard with server-sent events:** the server tells open screens that a sale happened or the stock changed, and each screen fetches the numbers again with its own permissions. The notice carries no data, so nobody sees what they are not allowed to. If the connection drops, it reconnects by itself.
- **Stock forecast with no black box:** the average daily sales of the last 28 days, with more weight on the last week. From that comes how many days the product lasts and how much to buy for the chosen days without going below the minimum stock. Cancelled sales do not count and each forecast says if its confidence is high, medium or low.
- **Read-only audit log:** every change to a price, stock, account, permission or cash register keeps who made it and the value before and after. Passwords never go into the log.
- **Cost saved with each sale**, so report profits do not change when the cost price changes.
- **Demo mode:** the data goes back to the start every night, with the dates moved to the current day, and the visitor account cannot change accounts, passwords or backups.

## Security
What is in place and how to report a flaw without making it public: [SECURITY.md](SECURITY.md).

- bcrypt passwords, 1-hour revocable sessions and HS256-only tokens.
- Permissions checked on the server on every route, and a test that requests every private route without a session.
- Always parameterised SQL, content-checked files and a per-IP rate limit.
- Content-Security-Policy and security headers on the site and the API.
- `npm audit`, CodeQL and Dependabot on GitHub.

## Next steps
- [ ] Run the real store on its own server, with a domain and HTTPS
- [ ] Login with Google account

## Author
**Garciano Tinany** - Full-Stack Developer

[LinkedIn](https://www.linkedin.com/in/garciano-tinany-03b624430/) · [Email](mailto:devtinany@gmail.com)
