# ScoreVision

Plataforma web responsiva (mobile-first) para acompanhar partidas de futebol em tempo real, inspirada no Sofascore.

## 🎯 Funcionalidades

### ✅ Implementado
- **Jogos do dia**: Lista de partidas agrupadas por campeonato com atualização em tempo real
- **Página da partida**: Placar, estatísticas, eventos, WebSocket para atualizações ao vivo
- **Campeonatos**: Tabela de classificação
- **Times**: Elenco, últimas partidas
- **Jogadores**: Perfil básico
- **Busca global**: Busca por times, jogadores e campeonatos
- **WebSocket**: Atualizações em tempo real via Socket.IO
- **Análises ao vivo**: xG, momentum, probabilidade de vitória (backend)

### 🚧 Pendente (Etapa 4)
- Favoritos (times, jogadores, campeonatos)
- Tema claro/escuro
- PWA instalável
- SEO avançado

### 🚧 Pendente (Etapa 5)
- Sistema de áudio (ScoreVision Sound)
- Sons para gols, cartões, substituições
- Painel de configurações de som
- Fila de sons com prioridade

### 🚧 Pendente (Etapa 6)
- Gráfico de momentum
- Shot map visual
- Comentário automático com IA
- Alertas inteligentes

## 🛠 Stack Tecnológico

### Backend
- **Node.js** + **Fastify** (API REST)
- **PostgreSQL** (banco de dados)
- **Redis** (cache e filas)
- **Socket.IO** (WebSocket para atualizações em tempo real)
- **BullMQ** (filas para workers assíncronos)
- **API-Football** (dados de futebol)

### Frontend
- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Recharts** (gráficos)
- **Howler.js** (áudio)

### WebSocket
- **Socket.IO** - Atualizações em tempo real
- **Socket.IO Redis Adapter** - Escalar horizontalmente
- Porta: 3002 (configurável via WS_PORT)

## 📋 Pré-requisitos

- Node.js 18+
- Docker e Docker Compose
- Git

## 🚀 Instalação

### 1. Clonar o repositório

```bash
git clone <repo-url>
cd ScoreVision
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.example .env
```

Edite o arquivo `.env` e configure as variáveis necessárias:

```env
# Senha do PostgreSQL (obrigatória: o docker compose não sobe sem ela)
DB_PASSWORD=uma_senha_sua

# API de Futebol (obter em https://api-football.com/)
FOOTBALL_API_KEY=sua_chave_aqui

# IA Anthropic (opcional)
ANTHROPIC_API_KEY=sua_chave_aqui
```

### 3. Iniciar banco de dados (PostgreSQL + Redis)

```bash
docker compose up -d postgres redis
```

O schema SQL e os dados de exemplo serão carregados automaticamente na primeira inicialização.

### 4. Instalar dependências do backend

```bash
cd backend
npm install
```

### 5. Iniciar o backend

```bash
npm run dev
```

O servidor API estará rodando em `http://localhost:3001`

### 6. Instalar dependências do frontend

```bash
cd ../frontend
npm install
```

### 7. Configurar variáveis de ambiente do frontend

```bash
cp .env.example .env.local
```

### 8. Iniciar o frontend

```bash
npm run dev
```

O frontend estará rodando em `http://localhost:3000`

## 📁 Estrutura de Pastas

```
ScoreVision/
├── frontend/                    # Next.js 14 (App Router)
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── match/[id]/
│   │   ├── league/[id]/
│   │   ├── team/[id]/
│   │   ├── player/[id]/
│   │   └── search/
│   ├── components/
│   ├── lib/
│   └── public/
├── backend/                     # Node.js + Fastify
│   ├── src/
│   │   ├── server.ts
│   │   ├── routes/
│   │   ├── services/
│   │   ├── workers/
│   │   ├── db/
│   │   └── types/
│   └── package.json
├── database/
│   ├── schema.sql
│   └── seed.sql
├── docker-compose.yml
├── .env.example
└── README.md
```

## 🔌 Endpoints da API

### Partidas
- `GET /api/matches` - Buscar partidas por data
- `GET /api/matches/live` - Buscar partidas ao vivo
- `GET /api/matches/finished` - Buscar partidas finalizadas
- `GET /api/matches/upcoming` - Buscar partidas agendadas
- `GET /api/matches/:id` - Buscar partida por ID
- `GET /api/matches/:id/details` - Buscar detalhes completos
- `GET /api/matches/:id/events` - Buscar eventos
- `GET /api/matches/:id/statistics` - Buscar estatísticas
- `GET /api/matches/:id/lineups` - Buscar escalações
- `GET /api/matches/:id/shots` - Buscar chutes (shot map)

### Campeonatos
- `GET /api/leagues` - Buscar todos os campeonatos
- `GET /api/leagues/:id` - Buscar campeonato por ID
- `GET /api/leagues/:id/standings` - Buscar classificação
- `GET /api/leagues/:id/topscorers` - Buscar artilheiros

### Times
- `GET /api/teams` - Buscar todos os times
- `GET /api/teams/:id` - Buscar time por ID
- `GET /api/teams/:id/details` - Buscar detalhes completos
- `GET /api/teams/:id/matches` - Buscar partidas do time
- `GET /api/teams/:id/players` - Buscar jogadores do time

### Jogadores
- `GET /api/players/:id` - Buscar jogador por ID

### Busca
- `GET /api/search?q=termo&type=all` - Busca global

### Provedor de dados esportivos (proxy da API externa)
Estas rotas retornam dados **normalizados** (modelo único `Jogo`, `Time`, `Evento`, `Estatistica`) e incluem o campo `stale: true` quando servem dados de cache após falha da API.

- `GET /api/jogos/ao-vivo` - Jogos ao vivo agora
- `GET /api/jogos/por-data?data=YYYY-MM-DD` - Jogos de uma data
- `GET /api/jogos/:id` - Detalhes de uma partida
- `GET /api/jogos/:id/completo` - Partida + eventos + estatísticas + escalações
- `GET /api/jogos/:id/eventos` - Eventos (gols, cartões, substituições)
- `GET /api/jogos/:id/estatisticas` - Estatísticas da partida
- `GET /api/jogos/:id/escalacoes` - Escalações
- `GET /api/classificacao/:campeonatoId?temporada=AAAA` - Classificação
- `POST /api/ia/analise` - Análise por IA. Body: `{ "tipo": "jogo", "jogoId": 123 }` ou `{ "tipo": "pergunta", "pergunta": "..." }`. Retorna JSON estruturado (resumo, pontos-chave, comparativo, probabilidades) ou resposta de pergunta. Rate limit por IP (`AI_ANALYSIS_DAILY_LIMIT`, padrão 30/dia) e cache por jogo+momento.

## 🧭 Módulo de navegação (abas)

O app tem 5 abas principais com rotas próprias e compartilháveis:

| Aba | Rota | Conteúdo |
|---|---|---|
| Partidas | `/partidas?data=AAAA-MM-DD&liga=ID&filtro=` | Carrossel de 15 dias, filtros por status/liga/favoritos, agrupado por campeonato, polling 20s–60s pausado em aba oculta |
| Classificações | `/classificacoes` e `/classificacoes/:ligaId?temporada=` | Seletor de liga/temporada, ordenação por coluna, abas Geral/Casa/Fora, zonas coloridas, últimos 5 jogos |
| Ligas | `/ligas` | Cards agrupados por continente com busca e favoritos |
| Liga | `/liga/:id` | Sub-abas: jogos por rodada, classificação, artilheiros, times |
| Times | `/times` | Busca + filtro por país, estrelas de favorito |
| Time | `/time/:id` | Sub-abas: resumo (próximo jogo, últimos 5, posição), jogos, elenco por posição, estatísticas, classificação |
| Escalações | `/escalacoes` | Jogos do dia com escalação divulgada + campo em SVG por formação |
| Jogo | `/jogo/:id` | Sub-abas: resumo, estatísticas, escalações, lance a lance, confronto direto, análise |
| IA | `/ia` | Chat com sugestões, insights do dia, histórico local, respostas em streaming |

### Navegação inferior flutuante
`components/layout/BottomNav.tsx` — barra em formato de pílula flutuante (vidro/`backdrop-filter`, cantos 26px, margem das bordas, `env(safe-area-inset-bottom)`). 5 itens: Partidas (badge pulsante com jogos ao vivo), Classificação, **IA** (botão central em destaque), Times e **Mais** (folha inferior com Ligas, Escalações, Favoritos, Configurações). Esconde ao rolar para baixo, volta ao subir; tocar na aba ativa rola ao topo; `navigator.vibrate(10)` onde suportado; `role="navigation"` + `aria-current`.

### Análise por IA
- **Backend**: `backend/src/services/aiAnalysis.ts` + `routes/ia.ts` (`POST /api/ia/analise`). A chave `ANTHROPIC_API_KEY` fica só no backend; o prompt de sistema proíbe inventar dados e pede JSON. Cache Redis por jogo+momento (5 min ao vivo / 1h final), timeout 8s, rate limit por IP, e **fallback determinístico** com os dados reais quando a IA está desligada/indisponível.
- **Frontend**: `lib/ia.ts` (cliente + mocks), `app/ia/page.tsx` (chat com streaming simulado, histórico em `localStorage`, sugestões), `components/ia/CardAnalise.tsx` (resumo, bullets, comparativo, barras de probabilidade com disclaimer, copiar/feedback) e botão **"Analisar com IA"** em `/jogo/[id]` abrindo `BottomSheet`.
- **Config**: `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `AI_ANALYSIS_ENABLED`, `AI_ANALYSIS_TIMEOUT_MS`, `AI_ANALYSIS_DAILY_LIMIT` em `backend/.env` (ver `.env.example`). Sem chave, o app continua funcional com análises baseadas em template.

Rotas antigas redirecionam: `/` → `/partidas`, `/match/:id` → `/jogo/:id`, `/league/:id` → `/liga/:id`, `/team/:id` → `/time/:id`.

### Design system
Componentes em `frontend/components/ui/` (`Tabs`, `Chip`, `Badge`, `Skeleton`, `EmptyState`, `ErrorState`, `StatBar`) + tokens CSS em `globals.css` (cores semânticas, espaçamento 4px, `prefers-reduced-motion`, foco visível). Tema claro/escuro com preferência do sistema e alternância manual persistida.

### Favoritos
Times e ligas favoritos ficam em `localStorage` (`scorevision:favoritos:v1`) via `lib/favorites.ts` — pronto para migrar a conta de usuário.

### Modo mock
```env
# frontend/.env.local
NEXT_PUBLIC_USE_MOCK=true
```
Dados de exemplo em `frontend/lib/mock/data.ts` (jogos, classificação, ligas, times) — permite desenvolver sem API. O backend também tem `MOCK_MODE` para os workers.

## 🧪 Modo MOCK

Para testar sem chave de API de futebol, ative o modo mock:

```env
MOCK_MODE=true
```

Isso usará dados fictícios e simulará partidas em tempo acelerado.

## 📊 Workers

### Worker de Sincronização
Sincroniza dados da API externa em intervalos regulares:

```bash
npm run worker:sync
```

Intervalos configuráveis via variáveis de ambiente:
- Partidas ao vivo: 15-30 segundos
- Partidas agendadas: 5 minutos
- Partidas finalizadas: 10 minutos
- Classificação: 1 hora

### Worker de Análise
Processa análises assíncronas (xG, momentum, probabilidade) via filas BullMQ:

```bash
npm run worker:analysis
```

Tipos de jobs:
- `calculate_xg` - Calcula xG de chutes
- `calculate_momentum` - Calcula momentum e detecta pressão
- `calculate_win_probability` - Calcula probabilidade de vitória ao vivo
- `generate_insight` - Gera insights automáticos
- `generate_commentary` - Gera comentários com IA (opcional)

## 🐳 Docker Compose

Serviços disponíveis:

- `postgres` - PostgreSQL em `127.0.0.1:5432`
- `redis` - Redis em `127.0.0.1:6379`
- `pgadmin` - Interface web do PostgreSQL em `127.0.0.1:5050` (opcional, profile `tools`)
- `redis-commander` - Interface web do Redis em `127.0.0.1:8081` (opcional, profile `tools`)

Todas as portas ficam acessíveis só na própria máquina. As credenciais vêm do `.env`.

Para iniciar também as ferramentas opcionais (defina `PGADMIN_PASSWORD` e
`REDIS_COMMANDER_PASSWORD` no `.env` antes):

```bash
docker compose --profile tools up -d
```

Para parar:

```bash
docker compose down
```

## 🚢 Deploy

### Backend (Railway/Render)

1. Push do código para GitHub
2. Conectar Railway/Render ao repositório
3. Configurar variáveis de ambiente
4. Deploy automático

### Frontend (Vercel)

1. Push do código para GitHub
2. Conectar Vercel ao repositório
3. Configurar variáveis de ambiente
4. Deploy automático

## 📝 API de Futebol

Este projeto usa a [API-Football](https://api-football.com/).

**Planos disponíveis:**
- **Free**: 100 requisições/dia
- **Tier 1**: 1000 requisições/dia
- **Tier 2**: 3000 requisições/dia
- **Tier 3**: 10000 requisições/dia

Recursos que dependem de plano pago:
- Estatísticas detalhadas de partidas
- Escalações completas
- Chutes (shot map)
- xG da API

## 🏟️ Provedor de dados (arquitetura intercambiável)

O backend expõe uma camada de provedor em `backend/src/providers/`:

- `types.ts` — interface `SportsProvider` e modelos normalizados (`JogoNormalizado`, `EventoNormalizado`, `EstatisticaNormalizada`, `EscalacaoNormalizada`, `ClassificacaoNormalizada`)
- `normalize.ts` — converte a resposta da API-Football para o modelo único
- `apiFootballProvider.ts` — implementação atual (API-Football)
- `index.ts` — fábrica; troque `SPORTS_PROVIDER` no `.env` para usar outro provedor sem alterar rotas ou front-end

### Cache e rate limit
- Jogos ao vivo: TTL de 15s (`CACHE_LIVE_TTL`)
- Detalhes de partida: 60s (`CACHE_MATCH_TTL`)
- Classificação: 5 min (`CACHE_STANDINGS_TTL`)
- Dados estáticos (times, campeonatos, escalações): 1h (`CACHE_STATIC_TTL`, `CACHE_TEAMS_TTL`)
- Backup de 24h: se a API falhar, o backend serve o último dado bom com `stale: true`
- Retry com backoff exponencial em erros 429/5xx (`fetchWithRetry` em `services/footballApi.ts`)

## 🛡️ Fontes de dados, termos de uso e créditos

- **Dados de partidas, classificação, eventos, estatísticas e escudos**: [API-Football / API-Sports](https://www.api-football.com/). Consulte os [termos de uso](https://www.api-football.com/terms) da sua conta/plano. A chave fica apenas no backend (`FOOTBALL_API_KEY`), nunca no front-end.
- **Escudos de clubes**: exibidos a partir de `logo_url` fornecido pela API e/ou arquivos SVG locais em `frontend/public/clubes/`. **Os escudos são marcas registradas dos respectivos clubes e federações.** Use-os apenas conforme a licença da fonte e a política de uso da API contratada. O projeto inclui um escudo genérico (iniciais sobre círculo nas cores do clube) como fallback para clubes sem arte disponível.
- **Sons**: ver `CREDITS.md` (fontes CC0/licenciadas).

### Catálogo de ligas e escudos

- **Catálogo de ligas**: `backend/config/ligas.config.json` — ~40 ligas em 3 prioridades (Brasil, América do Sul, Europa/Mundo), cada uma com `ativa`, `tipo`, `apiId` (ou resolução por nome) e temporada. Desligue uma liga com `"ativa": false`.
- **Aliases**: `backend/config/aliases.json` — nomes alternativos para deduplicar clubes entre fontes (ex.: "CR Flamengo" = "Flamengo").
- **Importação**:
  ```bash
  cd backend
  npm run importar:ligas                                  # todas as ligas ativas
  npm run importar:escudos -- --liga=brasileirao-a        # uma liga
  npm run importar:escudos -- --tudo --so-novos           # só novos
  npm run importar:escudos -- --liga=x --forcar           # reimporta
  npm run importar:escudos -- --sem-wikimedia             # pula fonte Wikimedia
  ```
- **Fontes de escudo (ordem)**: arquivo local `assets/escudos/` → SVG do Wikimedia (somente licença livre verificada, sanitizado anti-XSS) → logo PNG da API-Football → fallback com sigla. Nada é baixado de fonte sem licença clara.
- **Saída**: `frontend/public/escudos/{slug}.svg|png` + `manifest.json` (fonte, licença, autor, hash sha256) e tabela `escudos` no Postgres. Relatório em `backend/reports/importacao-*.json`.
- **Agendamento semanal** (cron do SO): `0 4 * * 1 cd /caminho/ScoreVision/backend && npm run importar:escudos -- --tudo --so-novos`
- **Página de créditos**: `/creditos` no app + `CREDITOS.md` na raiz.

### Como adicionar um novo clube (escudo)
1. Adicione a entrada em `frontend/lib/clubes.ts` (`slug`, `nome`, `sigla`, cores, aliases).
2. Salve o arquivo em `assets/escudos/{slug}.svg` (ou `.png`/`.webp`) e rode `npm run importar:escudos -- --forcar`, **ou** deixe o importador buscar automaticamente via API/Wikimedia.
3. O componente `<Escudo>` resolve na ordem: `/escudos/{slug}.svg` → `/escudos/{slug}.png` → logo da API → `/clubes/{slug}.svg` → fallback com iniciais.

## ⚠️ Pendências e limitações conhecidas

- **Variação de posição** na classificação: a API-Football não retorna histórico de posições; a coluna de varuição depende de snapshot anterior (não implementada).
- **Zona colorida lateral** na tabela: implementada via legenda/cores de posição; a faixa lateral colorida por linha pode ser refinada.
- **Chaveamento mata-mata** (oitavas/quartas/semi): não implementado — depende do tipo de fase do campeonato.
- **Confronto direto e forma recente**: implementados parcialmente (últimos jogos via `/api/matches/team/:id`); o endpoint dedicado `fixtures/headtohead` existe no provider e pode ser conectado.
- **Jogadores ausentes/lesionados** na escalação: a API-Football não fornece motivo de ausência de forma consistente.
- **Busca com autocomplete**: a página `/search` existe com debounce; o dropdown de autocomplete inline no header é melhoria pendente.
- **Virtualização de listas**: listas longas ainda não usam virtualização (avaliar se >100 itens).
- **Service worker / PWA offline**: manifest existe; cache offline de assets é pendente.
- **Testes de componente**: há testes unitários dos normalizadores (`backend/src/tests/normalize.test.ts`); testes de UI são pendentes.
- **Pull-to-refresh**: gesto não implementado nas listas (o botão "Tentar novamente" e o polling cobrem o refresh).
- **Streaming real da IA**: a resposta chega completa e é revelada progressivamente no front; SSE/WebSocket para tokens reais é melhoria pendente.
- **Notificações push**: onboarding menciona, mas Web Push não está implementado.
- **BottomNav no desktop**: a pílula flutuante é mantida centralizada em todas as larguras; uma sidebar recolhível pode ser avaliada.

## 🔐 Segurança

- Nunca commitar `.env` ou chaves de API
- Usar variáveis de ambiente para secrets
- Habilitar rate limiting em produção
- Usar HTTPS em produção

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

## 📄 Licença

MIT

## 📞 Suporte

Para suporte, abra uma issue no GitHub ou envie um e-mail para support@scorevision.com.

## 🔥 Firebase

Integração completa com Firebase (SDK modular v9+): Auth, Firestore, Storage, Functions, FCM, Hosting, Analytics e App Check.

### Serviços usados
- **Auth**: e-mail/senha, Google, anônimo (visitante→conta). Erros traduzidos para PT-BR. `/login` e `/perfil` (exclusão de conta com reautenticação — LGPD).
- **Firestore**: `usuarios/{uid}` + subcoleções `favoritos`, `analisesSalvas`, `dispositivos`; `ligas`, `times`, `jogos`(+`eventos`), `classificacoes`, `analisesIA` (cache compartilhado), `config/app`. Leitura pública de dados de futebol; escrita só via Functions/Admin SDK.
- **Tempo real**: `onSnapshot` com unsubscribe ao sair da tela + pausa em aba oculta; `persistentLocalCache` para offline.
- **Favoritos**: `localStorage` continua a fonte imediata; `lib/firebase/favoritosSync.ts` sincroniza com a nuvem quando logado (merge na inicialização).

### Estrutura
```
frontend/lib/firebase/   client.ts (init+emuladores), auth.ts, firestore.ts,
                         favoritosSync.ts, notificacoes.ts, analytics.ts
functions/               Cloud Functions (Node 20, TS, v2, southamerica-east1)
  src/sync.ts            syncJogos (5min), syncClassificacoes (diário)
  src/analise.ts         gerarAnalise (callable, App Check, Secret Manager)
  src/triggers.ts        onUserCreate/onUserSignedIn/onUserDelete
  src/notificacoes.ts    FCM quando jogo de favorito começa/tem gol/termina
firestore.rules          deny-by-default; dados de futebol read-only p/ clientes
storage.rules            avatares/{uid} ≤2MB image/*; escudos read-only
tests/                   testes das regras no emulador
functions/scripts/seed.mjs   seed do emulador
```

### Setup
```bash
npm i -g firebase-tools
firebase login
firebase projects:create scorevision-dev   # e scorevision-prod
# .firebaserc já aponta dev/prod — ajuste os IDs reais

# Frontend
cd frontend && cp .env.example .env.local   # preencher NEXT_PUBLIC_FIREBASE_*

# Functions
cd functions && npm install
firebase functions:secrets:set FOOTBALL_API_KEY
firebase functions:secrets:set ANTHROPIC_API_KEY
firebase functions:secrets:set ANTHROPIC_MODEL --value "claude-haiku-5-5"  # opcional

# Emuladores locais
firebase emulators:start                    # Auth 9099, Firestore 8080, Functions 5001, Storage 9199
# front: NEXT_PUBLIC_USE_EMULATORS=true no .env.local
# seed: FIRESTORE_EMULATOR_HOST=localhost:8080 node functions/scripts/seed.mjs

# Deploy
firebase deploy --only firestore:rules,firestore:indexes,storage
firebase deploy --only functions
firebase deploy --only hosting              # requer `next build` com output estático
```

### Testes das regras
```bash
firebase emulators:start --only firestore
cd tests && npm install && npm run test:rules
```

### Custos (estimativa)
- Spark (free): Auth 50k MAU, Firestore 1GiB/50k reads/dia, Functions 2M invocações — suficiente para dev/hobby.
- Blaze (pay-as-you-go) necessário para Functions agendadas e FCM em produção.
- `syncJogos` a cada 5min = ~8.6k invocações/mês (dentro do free tier do Blaze).
- Configure **budget alerts** no GCP Console e limites de instâncias nas Functions.
- App Check (reCAPTCHA v3) ativado em `gerarAnalise` via `enforceAppCheck: true`.
