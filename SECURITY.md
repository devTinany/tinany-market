# Segurança

[English below](#security-policy)

## Como avisar de uma falha

Se encontrares uma falha de segurança, não abras uma issue pública. Usa o botão **Report a vulnerability** no separador **Security** deste repositório: a mensagem fica privada entre ti e o autor.

Diz o que encontraste, como se repete e o que alguém conseguiria fazer com ela. Respondo dentro de uma semana e, quando a correção sair, digo o teu nome no registo de mudanças, se quiseres.

Para experimentar, usa o site de demonstração ou a tua própria cópia com Docker. Não tentes deitar o servidor abaixo nem mexer em contas que não são tuas.

## Versões com correções

| Versão | Recebe correções |
|---|---|
| 1.x (a `main`) | Sim |
| Mais antigas | Não |

## O que o sistema já faz

**Contas e sessões**
- Senhas guardadas com bcrypt e nunca devolvidas pela API; mínimo de 8 caracteres.
- Login travado depois de 5 tentativas por conta e 50 por IP em 15 minutos, com o mesmo tempo de resposta quer a conta exista quer não.
- Sessões de 1 hora guardadas na base de dados: sair, mudar a senha ou bloquear a conta termina-as logo.
- Tokens assinados só com HS256; um token sem assinatura ou com outro algoritmo é recusado.
- Recuperação de senha com um código aleatório de uso único, guardado só em resumo (SHA-256) e válido 30 minutos.

**Permissões**
- Cada rota confirma a sessão e o nível de acesso no servidor, não só no ecrã. Os testes pedem cada uma das rotas privadas sem sessão e exigem 401, e outro teste garante que nenhuma rota fica de fora da lista.
- Cada caixa só vê o seu próprio caixa, a não ser que tenha permissão para ver todos; o chat só mostra as conversas de quem faz parte delas.
- Cada acesso negado fica registado com a conta e o IP. As mudanças de preços, stock, contas e permissões ficam no registo de auditoria, que não se pode mudar nem apagar.

**Dados que chegam**
- Todas as consultas à base de dados usam parâmetros; as ordenações só aceitam valores de uma lista fixa.
- As imagens e anexos são confirmados pelo conteúdo (JPG, PNG, WEBP ou PDF), têm tamanho máximo e ganham um nome aleatório.
- Pedidos JSON limitados a 100 KB e limite geral de 600 pedidos por minuto por IP.
- O webhook do WhatsApp confere a assinatura de cada mensagem.

**Navegador**
- Content-Security-Policy no site e na API: um script injetado não corre nem envia dados para fora.
- HSTS, X-Frame-Options, nosniff, Referrer-Policy e Permissions-Policy em todas as respostas.
- CORS só para o endereço do site.

**Código e bibliotecas**
- Em cada envio: testes de segurança automáticos, `npm audit` às bibliotecas que vão para produção e análise do código com CodeQL.
- O Dependabot abre pedidos de alteração quando sai uma versão nova de uma biblioteca, de uma GitHub Action ou de uma imagem Docker.
- Os segredos ficam no `.env`, que nunca entra no Git. Os contentores Docker correm sem ser root.

## Limites conhecidos

- O token da sessão fica no `localStorage` do navegador. A CSP reduz o risco de um script o ler, mas um cookie `httpOnly` seria mais forte.
- O limite de pedidos e as tentativas de login ficam na memória do servidor: com vários servidores, cada um conta à parte.
- O CSP do site ainda permite `'unsafe-inline'` nos scripts, porque o Next.js mete scripts na página.

---

## Security policy

**Reporting:** please do not open a public issue. Use **Report a vulnerability** in this repository's **Security** tab, so the report stays private. Say what you found, how to reproduce it and what an attacker could do. You will get an answer within a week. Test on the demo site or on your own Docker copy, and do not try to take the server down or touch accounts that are not yours.

**Supported versions:** only 1.x (the `main` branch) receives fixes.

The list above (in Portuguese) describes what is already in place: bcrypt passwords, login lockout, revocable sessions, HS256-only tokens, server-side permissions on every route, an append-only audit log, parameterised SQL, content-checked uploads, a general rate limit, CSP and security headers, `npm audit`, CodeQL and Dependabot on every push.
