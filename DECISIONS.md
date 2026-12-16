# DECISIONS

Registro das decisões de produto/engenharia tomadas durante a execução do plano de melhoria.

## Fase 1 — Base confiável

### D1. TypeScript fixado em 5.9.3 (não 6.x)
- O lockfile do projeto resolve `typescript@5.9.3`. O erro `TS5107` citado na auditoria vinha de um
  `tsc` 6.0.3 **global** do ambiente de análise, não do projeto.
- `package.json` (backend e frontend) agora fixa `"typescript": "5.9.3"` (sem `^`) e os lockfiles foram
  alinhados. Migrar para TS 6+ fica como decisão futura e consciente.
- O backend foi verificado nas duas versões (5.9.3 e 6.0.3): `tsc --noEmit` limpo, sem flags.

### D2. `module`/`moduleResolution` = `NodeNext`, mantendo CommonJS
- O backend continua CJS (sem `"type": "module"` no `package.json`), então os imports sem extensão
  seguem válidos e o `dist/server.js` não muda de formato. Migrar para ESM seria churn sem ganho agora.
- Removido `allowSyntheticDefaultImports` (redundante com `esModuleInterop` + NodeNext).

### D3. Formato único de erro da API
- Formato: `{ "error": { "message": string, "statusCode": number, "details"?: [...] } }`.
- `ZodError` → **400** com mensagem legível e `details` por campo (antes virava 500).
- Erros 5xx devolvem sempre "Erro interno do servidor"; o detalhe real fica só no log.
- As 33 respostas `{ error: 'texto' }` das rotas foram migradas para o helper `sendError`.
- Frontend: `fetchAPI` lança `ApiError` (com `statusCode`) usando a mensagem do servidor.

### D4. docker-compose
- Portas publicadas só em `127.0.0.1`.
- `DB_PASSWORD` é **obrigatória** (sem senha padrão): o compose falha com mensagem clara.
- pgAdmin e Redis Commander ficam no profile opcional `tools` e exigem senha própria no `.env`.
- Removida a chave `version` (obsoleta no Compose v2); pgAdmin fixado em `8` em vez de `latest`.
- Redis sem senha: aceitável porque só escuta em loopback. Revisar no `docker-compose.prod.yml` (Fase 5).

### D5. Higiene
- Logo movido para `design/logo-reference.jpg`.
- Removido `frontend/app/_not-found.tsx` (duplicado; o Next gera `/_not-found` internamente e o
  `not-found.tsx` é o que vale).
- `.gitignore` não tinha `.next/` (a auditoria assumia que tinha): adicionado. Criados `.dockerignore`
  na raiz, no backend e no frontend.

### D6. Modelo de IA
- Padrão de `ANTHROPIC_MODEL` trocado para `claude-haiku-5-5` (código e `.env.example`).
  **Confirmar o ID vigente na documentação da Anthropic antes de ativar `AI_COMMENTARY_ENABLED`.**
