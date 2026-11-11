# 15: Início redesenhado

**What to build:** Pedido do Pedro em 11/11/2026: a tela inicial estava confusa, com caixas demais. Ele quer painéis mais intuitivos, com a quantidade de convidados **pagantes e não pagantes**, e menos informação desnecessária.

**Blocked by:** 11 (Convidados redesenhada), 12 (Margem extra)

**Status:** done

- [x] **Contagem regressiva** em destaque: "256 dias para o grande dia", com a data 25 · 07 · 2027. No dia aparece "É hoje!" e, depois, "Casados!". A data do casamento virou a constante `DATA_CASAMENTO` em `modulos/inicio.ts`.
- [x] **Painel Convidados:**
  - Dois números grandes: **Pagantes** (adultos, mais de 10 anos) e **Não pagantes** (crianças até 10 anos).
  - A mesma **linha de vagas** de Convidados (componente `LinhaVagas`), em versão compacta para não repetir o número: "Vagas do buffet · 20 de 200 ocupadas", vagas livres e extras.
  - Uma barra de **respostas**: confirmados, sem resposta e não vão, com "x de y responderam".
- [x] **Painel Buffet:** quanto falta em destaque, uma barra do que já foi pago ("48% de R$ 52.000,00") e o valor por mês até o prazo. Mostra um aviso se o prazo passou e "Quitado" quando estiver pago.
- [x] **Finanças do casal:** saldo do mês em destaque, com o que entrou e o que saiu.
- [x] Buffet e finanças lado a lado no computador, um embaixo do outro no celular.
- [x] **Personalizar** (escolher o que aparece, ticket 08) continua, mas discreto no rodapé, com interruptores liga/desliga.
- [x] Testes: contagem de dias (véspera, dia, depois e hoje). No navegador (modo demonstração), celular e computador, tema claro e escuro, sem erros no console.
