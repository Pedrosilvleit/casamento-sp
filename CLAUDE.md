## Agent skills

Em tarefas de código, usar sempre a skill `ponytail:ponytail` (nível full).

### Issue tracker

Issues are tracked as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default canonical labels (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix), recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Projeto

Painel de gestão do casamento (Next.js 16 + TypeScript, PWA). A planilha do Google é o banco de dados; spec e tickets em `.scratch/gestao-casamento/`.

- `npm run dev`: servidor local. Com `.env.local` em `PLANILHA_MODO=memoria` e `LOGIN_DEV=sim`, roda sem credenciais do Google (planilha falsa em memória + login por e-mail autorizado).
- `npm test`: testes (Vitest, planilha em memória). `npm run typecheck`: checagem de tipos.
- `npm run test:google`: teste de integração contra o Google de verdade (usa a planilha do `.env.local`, cria e apaga uma aba temporária).
- Em `PLANILHA_MODO=memoria`, a planilha falsa começa com a reprodução das abas antigas (`src/modulos/__fixtures__`), para testar a migração em `/admin`.
- Para um segundo servidor sem conflitar com o `npm run dev`: `NEXT_DIST_DIR=.next-teste`.
- Variáveis de ambiente documentadas em `.env.example`.
- Todo acesso ao Google Planilhas passa por `obterPlanilha()` (interface `AcessoPlanilha`); os testes usam `PlanilhaEmMemoria`. Novos módulos devem receber o acesso à planilha e a data de hoje como parâmetros, para serem testáveis.
- Toda página do painel e toda ação do servidor chama `exigirUsuario()` antes de qualquer coisa.
- Interface em pt-BR; valores com `formatarReais`, datas gravadas em ISO e exibidas com `formatarData`.

### Desenvolvimento e produção

- **`desenv`**: branch de trabalho. Na Vercel, vira o ambiente **Preview**, ligado à **cópia de testes** da planilha. Localmente, o `.env.local` também aponta para a cópia.
- **`main`**: **produção**, ligada à **planilha real**. Só recebe código pronto, por merge da `desenv` quando o Pedro pedir para publicar uma melhoria.
- Antes de publicar: `npm test`, `npm run typecheck` e um build (`NEXT_DIST_DIR=.next-build npx next build`, depois desfazer a mudança que o build faz no `tsconfig.json` e apagar `.next-build`).
- Colunas novas numa aba entram sempre **no fim**: a planilha real recebe o cabeçalho completo sozinha na primeira leitura.
- Configuração da produção, passo a passo: `scripts/wizard-producao.sh`.
