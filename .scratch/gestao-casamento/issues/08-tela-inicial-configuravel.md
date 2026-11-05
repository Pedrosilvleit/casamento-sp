# 08: Tela inicial configurável

**What to build:** Ao abrir o app, o Pedro e a Sophia veem um resumo com três blocos: convidados (confirmados, pendentes, não vão, vagas restantes), buffet (pago, restante, valor mensal necessário) e Financeiro Casados (saldo do mês atual). Cada pessoa pode mostrar ou esconder cada bloco. A escolha é separada por pessoa e fica salva na planilha, valendo no celular e no computador. Ver a spec: [../spec.md](../spec.md), histórias 8 a 16.

**Blocked by:** 03 (Convidados), 05 (Financeiro Casamento), 06 (Financeiro Casados)

**Status:** ready-for-agent

- [ ] Aba `Preferências` com as colunas `id`, `email`, `bloco` (`convidados` | `buffet` | `financeiro_casados`), `visivel`
- [ ] Tela inicial com os três blocos, reutilizando os cálculos dos tickets 03, 05 e 06
- [ ] O bloco do buffet localiza o contrato pelo nome "Buffet". Se ele não existir, o bloco mostra que não há contrato
- [ ] Opção para mostrar ou esconder cada bloco, salva por e-mail do usuário logado
- [ ] Sem preferência salva para um bloco, ele aparece
- [ ] Testes com a planilha em memória: preferências separadas por e-mail, padrão "tudo visível" e valores dos três blocos
