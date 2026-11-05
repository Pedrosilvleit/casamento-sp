# 06: Financeiro Casados

**What to build:** Na seção Financeiro Casados, o Pedro e a Sophia registram as entradas e saídas do casal (data, descrição, categoria livre, valor), veem um resumo por mês com entradas, saídas e saldo do mês, e o saldo acumulado. Começa vazio. Ver a spec: [../spec.md](../spec.md), histórias 47 a 52.

**Blocked by:** 01 (Esqueleto: login, PWA e acesso à planilha)

**Status:** done

- [x] Aba `Financeiro Casados` com as colunas `id`, `data`, `tipo` (`entrada` | `saida`), `descricao`, `categoria`, `valor`
- [x] Adicionar, editar e excluir (com confirmação) lançamentos, com a categoria em texto livre
- [x] Resumo por mês: entradas, saídas e saldo do mês, com os lançamentos de cada mês
- [x] Saldo acumulado de todos os meses até o atual
- [x] Mensagem amigável quando ainda não há lançamentos
- [x] Testes com a planilha em memória e data injetável: saldo do mês, saldo acumulado, meses sem lançamentos e lançamentos em meses diferentes
