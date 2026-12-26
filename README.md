# Cajueiro Imobiliário

Jogo de tabuleiro 3D online de comprar os pontos turísticos de Aracaju. De 2 a 4 pessoas, cada uma no próprio celular, com robôs, duplas, 14 bonecos e 50 níveis. PWA instalável.

- `public/regras.js`: regras puras, usadas pelo servidor, pelo treino sem conta e pelos testes. `public/dados.js`: casas, cartas e bonecos.
- `server.mjs`: arquivos, salas, relógio, robôs e XP. `lib/conta.mjs`: contas. `lib/db.mjs` e `db/`: banco e migrações.
- `public/app.js`: telas. `public/cena.js`: 3D.
- **Antes de alterar, leia `CLAUDE.md`**: quem cuida de cada parte, passos e recados entre as conversas.
- Projeto e decisões: `docs/projetos/cajueiro-imobiliario.md`. Créditos: `docs/creditos.md`.

## Shard Cloud
Aplicação a partir deste repositório, branch `main`, 512 MB, 1 vCPU, entrada `server.mjs`. As tabelas se criam sozinhas no schema `cajueiro`.

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Postgres `efcsys` |
| `SESSION_SECRET` | opcional: assina o login e os códigos. Vazia, o app cria a dele e guarda no banco |
| `ADMIN_EMAIL` | quem confirma este e-mail (Google ou código) vira Administrador Master |
| `GOOGLE_CLIENT_ID` | botão do Google (vazio: não aparece) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USUARIO`, `SMTP_SENHA`, `EMAIL_REMETENTE` | código de senha por e-mail (vazio: só senha provisória do Admin) |
| `DB_SCHEMA`, `DB_POOL_MAX`, `PORT` | opcionais: `cajueiro`, `5`, `80` |

Administrador sem Google nem e-mail: `update cajueiro.usuarios set admin = true where lower(usuario) = lower('SEU_USUARIO');`

## Testar
`npm test`, com `DATABASE_URL` de um Postgres **local** (o teste recusa outro).

## Publicar versão nova
Trocar a versão em `package.json`, `public/app.js`, `public/sw.js`, `public/404.html` e `public/offline.html`: é isso que mostra o aviso de atualização no celular.
