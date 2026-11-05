## Agent skills

### Issue tracker

Issues are tracked as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default canonical labels (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix), recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Projeto

Painel de gestão do casamento (Next.js 16 + TypeScript, PWA). A planilha do Google é o banco de dados; spec e tickets em `.scratch/gestao-casamento/`.

- `npm run dev`: servidor local. Com `.env.local` em `PLANILHA_MODO=memoria` e `LOGIN_DEV=sim`, roda sem credenciais do Google (planilha falsa em memória + login por e-mail autorizado).
- `npm test`: testes (Vitest). `npm run typecheck`: checagem de tipos.
- Variáveis de ambiente documentadas em `.env.example`.
- Todo acesso ao Google Planilhas passa por `obterPlanilha()` (interface `AcessoPlanilha`); os testes usam `PlanilhaEmMemoria`. Novos módulos devem receber o acesso à planilha e a data de hoje como parâmetros, para serem testáveis.
- Toda página do painel e toda ação do servidor chama `exigirUsuario()` antes de qualquer coisa.
- Interface em pt-BR; valores com `formatarReais`, datas gravadas em ISO e exibidas com `formatarData`.
