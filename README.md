# seuFinança

App web de finanças pessoais para um casal. Simples, bonito e em português (valores em BRL), com acesso restrito a dois e-mails, visões **Eu / Ela ou Ele / Nós**, dashboard, lançamentos, entradas e planejamento.

> **Privacidade primeiro:** os dados ficam no banco que você controla — **SQLite no computador** e **Postgres na Vercel**. Não há cadastro aberto, analytics ou chamadas externas.

---

## O que o app faz

- **Dashboard:** saldo de dinheiro livre, fechamento projetado, comprometimento da renda (verde/amarelo/vermelho) com detalhamento **débito / crédito / vales**, uso de vale-alimentação e vale-transporte, reserva de emergência, regra 50/30/20 ajustada, gráficos de categoria/evolução/previsão de 6 meses e insights simples.
- **Lançamentos:** gastos com categoria, tipo (fixo/variável), escopo (pessoal/compartilhado), meio de pagamento (**débito, crédito, VA ou VT**), recorrência e parcelas projetadas. Filtros, exclusão com **Desfazer** e exportação CSV.
- **Entradas:** salário, vale-alimentação, vale-transporte, extras e outros. Vales **nunca** entram na renda livre.
- **Planejamento:** reserva (3–12 meses), metas, simulador e previsão de 6 meses.
- **Ajustes:** nome, tema (claro/escuro/sistema), divisão 50/50 ou proporcional à renda livre, categorias essenciais, CSV e saída.
- **PWA:** instalável no celular, com ícones, manifest e cores de tema.

### Regras de negócio

| Regra | Como funciona |
| --- | --- |
| Valores | Sempre `Int` em **centavos**; a interface converte de/para `R$` |
| Renda livre | Salário + extras + outros; **VA e VT são separados** |
| Meios de pagamento | **Débito** sai da renda livre agora; **crédito** é fatura futura da mesma renda; VA/VT não entram nela |
| Comprometimento | Fixos + parcelas + crédito variável sobre a renda livre; `<50%` verde, `50–70%` amarelo, `>70%` vermelho. Fixos/parcelas no cartão não são contados duas vezes |
| 50/30/20 | Alvo de poupança ajustável (padrão 20%) comparado com o resultado real do mês |
| Reserva | Média de até 3 meses de gastos essenciais × N meses (padrão 6) |
| Compartilhados | Percentual configurável de quem pagou (padrão 50/50) ou proporcional à renda livre; mostra quem deve o quê |
| Datas | `Date` em UTC tratado como "dia civil" para evitar desvio de fuso |
| Estados vazios | Nunca mostram `NaN`, `Infinity` ou números absurdos |

Todas essas regras vivem em funções puras em [`lib/finance/`](lib/finance/) e são cobertas por testes.

---

## Stack

- **Next.js 16** (App Router, Server Components, Server Actions, `proxy.ts`), **React 19**, **TypeScript estrito**
- **Tailwind CSS 4** + **next-themes** (light/dark/system)
- **Prisma 7** + **SQLite** no desenvolvimento / **Postgres** em produção (Vercel) — o adapter é escolhido pela `DATABASE_URL`
- **Auth.js v5** (Credentials + bcrypt + JWT), **Zod**, **React Hook Form**
- **Recharts**, **Framer Motion**, **lucide-react**
- **Vitest** para testes puros, **ESLint** e `tsc --noEmit` para qualidade

---

## Rodando localmente

Requisitos: **Node 22+** e npm.

```bash
npm install
cp .env.example .env
```

Edite `.env`:

```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="cole-aqui-um-secret-aleatorio"
ALLOWED_EMAILS="marinhoronaldo02@gmail.com,hosanaemanuelly2003@gmail.com"
AUTH_TRUST_HOST=true
```

Gere o secret com:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Depois:

```bash
npm run db:generate
npm run db:migrate      # cria o banco e a tabela
npm run seed            # obrigatório: categorias + casal + configurações + metas
npm run seed:demo       # opcional: 3 meses de dados de exemplo
npm run dev
```

Abra <http://localhost:3000>. Na primeira entrada, o e-mail da allowlist pede a criação da senha (mínimo 8 caracteres).

> `ALLOWED_EMAILS` define a referência da divisão: o **primeiro e-mail** é "a pessoa 1" nos percentuais de gastos compartilhados. E-mails são normalizados com `trim` + `lowercase`.

### Dados de demonstração (opcionais)

O `npm run seed:demo` cria **3 meses de lançamentos falsos** (salário, vales, aluguel, mercado, farmácia etc.) com o prefixo `[demo] ` na descrição. Serve apenas para você ver o dashboard com gráficos e números preenchidos logo no primeiro login. **Não coloque isso em produção.**

Para apagar somente esses registros e manter seus lançamentos reais, metas, categorias e configurações:

```bash
npm run demo:clear
```

O `npm run seed:demo` também começa chamando essa mesma limpeza, então pode ser rodado quantas vezes quiser sem duplicar dados. Já o `npm run seed` (obrigatório) **não cria** dados falsos: ele só prepara categorias, usuários, casa, configurações e metas.

### Scripts

| Comando | Função |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | `prisma generate` + build de produção |
| `npm start` | Sobe o build de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript sem emitir arquivos |
| `npm test` | Vitest (funções financeiras + allowlist) |
| `npm run test:watch` | Vitest em modo watch |
| `npm run db:push` | Sincroniza schema sem migration (útil para protótipos) |
| `npm run db:migrate` | Cria/aplica migrations em desenvolvimento |
| `npm run seed` | Seed obrigatório (idempotente) |
| `npm run seed:demo` | Recria 3 meses de dados `[demo]` (apaga só os antigos) |
| `npm run demo:clear` | Apaga só os registros `[demo]`, preservando dados reais |

---

## Publicando na Vercel (forma recomendada)

A Vercel **não aceita SQLite**: o filesystem das funções é efêmero, então o `dev.db` desapareceria entre deploys. Em produção use **Postgres** (Neon, Supabase ou o marketplace da própria Vercel). O código já escolhe o adapter automaticamente em `lib/db.ts` pelo prefixo da `DATABASE_URL`; só o schema precisa ser ajustado uma vez.

### 1. Preparar o banco e o schema

Crie um banco Postgres e pegue a string de conexão (de preferência a **pooled**). Depois, na sua máquina, apontando `.env` para esse banco:

```env
DATABASE_URL="postgresql://usuario:senha@host:5432/seufinanca"
```

Edite `prisma/schema.prisma` trocando o provider:

```prisma
datasource db {
  provider = "postgresql" // era "sqlite"
}
```

A pasta `prisma/migrations` atual contém SQL do SQLite e **não serve para Postgres**. Renomeie-a como backup e gere uma nova migration:

```bash
mv prisma/migrations prisma/migrations-sqlite   # Windows: Rename-Item prisma\migrations prisma\migrations-sqlite
npx prisma migrate dev --name init
npm run seed                                    # categorias + casal + configurações + metas
```

> Se o provedor usar pooler (pgBouncer), coloque `?pgbouncer=true` na URL de runtime e use a URL **direta** para `migrate deploy`. Os lançamentos que estavam no `dev.db` SQLite **não** são migrados automaticamente — exporte o CSV antes, se precisar. Evite rodar `seed:demo` no banco de produção.

### 2. Configurar o projeto na Vercel

- **Build Command:** `npm run build` (ele já roda `prisma generate`)
- **Environment Variables:**

| Variável | Valor |
| --- | --- |
| `DATABASE_URL` | String do Postgres (a mesma usada acima) |
| `AUTH_SECRET` | Gere com `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `ALLOWED_EMAILS` | `marinhoronaldo02@gmail.com,hosanaemanuelly2003@gmail.com` |
| `AUTH_TRUST_HOST` | `true` |

O domínio é detectado automaticamente pela Vercel. Se usar domínio próprio com Auth.js, defina também `AUTH_URL=https://seu-dominio.com`.

### 3. Aplicar schema e seed em produção

A Vercel não oferece um shell persistente, então rode isto da sua máquina (ou num step de CI) com a `DATABASE_URL` apontando para o banco de produção:

```bash
npx prisma migrate deploy
npm run seed
```

Depois disso, entre no domínio com um dos e-mails da allowlist e crie a senha. O `deploy` é idempotente — pode rodar novamente sem apagar dados.

> O rate limit de login é em memória; na Vercel cada função tem a sua própria memória. Para exposição pública, adicione rate limiting no nível da plataforma (Vercel WAF, Upstash etc.).

---

## Docker (opcional — só para auto-hospedar)

Você **não precisa de Docker para rodar na Vercel**. O `Dockerfile` existe apenas como alternativa para VPS/servidor próprio: ele roda o build e mantém o SQLite em `/data`, montado como volume para os dados sobreviverem à recriação do contêiner.

```bash
docker build -t seufinanca .
docker volume create seufinanca-data

docker run -d --name seufinanca \
  -p 3000:3000 \
  -v seufinanca-data:/data \
  -e AUTH_SECRET="cole-aqui-um-secret-aleatorio" \
  -e ALLOWED_EMAILS="marinhoronaldo02@gmail.com,hosanaemanuelly2003@gmail.com" \
  -e AUTH_TRUST_HOST=true \
  seufinanca
```

Na primeira execução, o contêiner aplica as migrations e roda o seed obrigatório. Para incluir dados de exemplo: `-e SEED_DEMO=1`. Também dá para usar Postgres nele — basta passar `DATABASE_URL` e remover o volume SQLite. O Docker não foi testado neste ambiente (não há Docker instalado).

---

## Backup e restauração

### Backup completo (Postgres — Vercel)

Use o recurso de snapshots do seu provedor ou `pg_dump`:

```bash
pg_dump "$DATABASE_URL" > backups/seu-financa-$(date +%Y-%m-%d).sql
psql "$DATABASE_URL" < backups/seu-financa-2026-11-29.sql   # restaura (sobrescreve)
```

Guarde o arquivo fora do repositório e defina um backup automático no provedor. A exportação CSV da tela de Ajustes é só um complemento.

### Backup completo (SQLite — local)

Com a aplicação parada (ou sem escritas concurrentes):

```bash
# Linux/macOS/WSL/Git Bash
bash scripts/backup.sh

# Windows PowerShell
powershell -File scripts/backup.ps1
```

Os arquivos vão para `backups/`. Em Docker, o caminho é `/data/dev.db`:

```bash
docker cp seufinanca:/data/dev.db ./backups/backup-manual.db
```

### Restauração

```bash
bash scripts/restore.sh backups/2026-11-29-120000.db
powershell -File scripts/restore.ps1 backups\\2026-11-29-120000.db
```

O script guarda uma cópia de segurança do arquivo atual antes de substituí-lo. Em Docker:

```bash
docker cp ./backups/backup-manual.db seufinanca:/data/dev.db
docker restart seufinanca
```

### Backup parcial (CSV)

Em **Ajustes → Backup e saída**, exporte os lançamentos da visão e mês ativos. É útil para planilhas, mas **não substitui** o backup do banco (não inclui entradas, metas nem configurações).

---

## Segurança

1. **Tela:** o login verifica o e-mail na allowlist antes de mostrar a criação de senha.
2. **Login:** callbacks `signIn`/`jwt` do Auth.js validam e-mail normalizado e injetam o `id` na sessão.
3. **Servidor:** `proxy.ts` protege todas as rotas (exceto auth e assets públicos) e revalida a allowlist; `requireUser()`/`requireHousehold()` protegem ações e carregamento de dados.
4. Senhas com bcrypt; mensagens de erro genéricas; rate limit em memória por IP/e-mail para login e criação de senha.

> O rate limit em memória é adequado para uso doméstico/uma instância. Na Vercel, cada função tem sua própria memória; se expor o app publicamente, use rate limiting da plataforma e HTTPS.

Nunca commite `.env`, `.db` ou segredos — veja `.gitignore`.

---

## Decisões de arquitetura

- **Finanças puras testáveis:** `lib/finance/` não depende de React, Prisma nem do banco. A UI apenas interpreta o resultado.
- **Centavos inteiros:** evita erro de ponto flutuante; formatação BRL acontece só na borda.
- **Leitura em Server Components, mutação em Server Actions:** menos JavaScript no cliente e consultas com escopo de sessão.
- **Soft delete** (`deletedAt`) em entradas e gastos permite **Desfazer** por alguns segundos via toast.
- **Prisma 7 com driver adapters:** SQLite (`better-sqlite3`) no local e Postgres (`pg`) na Vercel usam o mesmo cliente gerado; `DATABASE_URL` decide o adapter.
- **Visões por search params:** `?view=eu|outro|nos` e `?month=AAAA-MM` sobrevivem a recarregamento e são usadas em todas as páginas, inclusive na exportação.
- **Privacidade da outra pessoa:** na visão "outro", gastos pessoais aparecem apenas agregados por categoria; compartilhados aparecem completos.
- **Animações respeitam `prefers-reduced-motion`**, foco visível e navegação por teclado.

### Estrutura principal

```
app/
  (app)/              # rotas autenticadas (dashboard, lançamentos, entradas, planejamento, ajustes)
  actions/            # Server Actions (escopo por usuário/casa)
  api/auth/           # Auth.js
  api/export/         # CSV
  login/              # primeiro acesso + login
components/
  features/           # formulários, listas, gráficos, shell
  providers/          # tema e toasts
  ui/                 # componentes próprios (Button, Card, Input, Sheet...)
lib/
  finance/            # regras puras + tipos
  validations/        # Zod (borda e formulário)
  data.ts             # carregamento agregado por visão/mês
  auth.ts, session.ts, allowlist.ts, rate-limit.ts, db.ts
prisma/               # schema, migrations, seeds
tests/                # Vitest
scripts/              # backup/restore
```

---

## Qualidade

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Todos os comandos foram executados com sucesso antes da entrega: lint sem erros nem avisos, typecheck limpo, 38 testes passando e build de produção concluído. Também foi feito um smoke test das rotas autenticadas e do redirecionamento de quem não está logado.
