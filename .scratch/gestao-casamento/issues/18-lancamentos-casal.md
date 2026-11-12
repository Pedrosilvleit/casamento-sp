# 18: Lançamentos Casal (substitui o Financeiro Casados)

**What to build:** Pedido do Pedro em 11/11/2026. Um menu próprio, **"Lançamentos Casal"**, inspirado na "Planilha Financeira - Pedro Gabriel" (só como modelo, sem importar dados). Tudo fica na mesma planilha do casamento, em abas novas. O "Casados" sai das abas do Financeiro.

**Status:** done (publicado na produção em 11/11/2026, commit d01b778)

## Como a planilha do Pedro funciona (lida em 11/11/2026)

- Uma aba por ano. Cada mês tem as colunas Data (1 a 31), Entrada, Saída, Diário e Saldo.
- Saldo do dia = saldo de ontem + entrada − (saída + diário). O saldo passa de um mês para o outro, e os meses futuros viram uma projeção.
- O diário é fixo (R$ 75/dia) e é descontado todos os dias, inclusive os futuros. As contas fixas e o salário (R$ 2.300 no dia 20 e R$ 2.500 no dia 30) são repetidos à mão em cada mês.
- Resumo do mês: Entradas, Saídas, Diário, Saída total (saídas + diário) e **Performance** (entradas − saída total).
- **Cores do saldo:** abaixo de −500 = vermelho forte; de −500 a 0 = vermelho claro; de 0 a 1.000 = amarelo claro; de 1.000 a 2.000 = verde claro; acima de 2.000 = verde forte.
- Aba Economia: por mês, entradas, economia (digitada) e % economizada.

## Decisões (Pedro, 11/11/2026)

- **Diário:** como na planilha, mas com o gasto real. Os gastos do dia a dia são lançados em categorias "do diário". Num dia que já passou, conta o que foi gasto de verdade; sem lançamento, conta zero. O que sobra do orçamento do diário do mês é **dividido pelos dias que faltam**. O futuro usa o diário planejado. Assim dá para ver o presente e o futuro.
- **Investimentos:** cadastro de cada investimento, aportes e resgates, atualização do saldo, % guardada por mês (como a aba Economia) e uma taxa de rendimento opcional, usada na simulação.
- **Dados:** começar do zero, informando o saldo inicial.

## Desenho

- **Categorias:** nome, tipo (entrada/saída), "entra no diário" e média mensal. Diário do mês = soma das médias das categorias do diário ÷ dias do mês, **arredondado para cima de R$ 5 em R$ 5**. Orçamento do diário no mês = diário × dias. A tela mostra também a média real dos meses anteriores.
- **Contas fixas** (repetem todo mês, no mesmo dia: salário, aluguel, assinaturas): entram na projeção dos dias futuros. Uma conta fixa de um dia que já passou e não foi lançada aparece como **"pendente"**, com um botão para confirmar (vira lançamento).
- **Lançamentos:** data, tipo, valor, categoria, descrição e (opcional) a conta fixa que ele confirma.
- **Saldo inicial:** valor e data de início.
- **Simulação:** parte do estado atual e acrescenta itens hipotéticos (gasto único, parcelado em N vezes, ou mensal por N meses; ou entrada extra) e/ou outro valor de diário. Compara o saldo projetado no fim de cada mês, sem e com o plano, nas cores da planilha, e diz se é viável (o ponto mais baixo e se/quando fica negativo).
- **Investimentos:** aporte sai do saldo e resgate volta para o saldo, no mesmo dia.

## Feito (11/11/2026)

- [x] Menu novo **"Lançamentos Casal"** ("Casal" na barra do celular). O "Casados" saiu do Financeiro: `/financeiro-casados` redireciona para `/casal`, e o módulo antigo foi apagado. A aba "Financeiro Casados" da planilha estava vazia e pode ser apagada à mão.
- [x] Abas novas na planilha do casamento: `Lançamentos Casal`, `Categorias`, `Contas Fixas`, `Investimentos`, `Movimentos Investimentos` e `Config Casal`. Teste garante que não colidem com as abas antigas.
- [x] Motor de cálculo puro (`modulos/casal-calculo.ts`), em centavos. Reproduz **exatamente** julho/2026 da planilha do Pedro: saldo de 2.442,89 a 1.385,99 e performance de −1.131,90.
- [x] **Dia a dia** (`/casal`): saldo de hoje, "pode gastar hoje" e projeção do fim do mês com as cores; contas fixas pendentes com "Confirmar" (ou "outro valor"); navegação por mês; resumo do mês (Entradas, Saídas, Diário, Saída total, Performance e Saldo no fim); lista dos dias como na planilha (entrou/saiu, diário real ou previsto em itálico, saldo colorido) que se abre para mostrar os lançamentos; legenda das cores.
- [x] **Diário redistribuído:** o que não foi gasto até ontem é dividido pelos dias que faltam. Hoje desconta o maior entre o gasto real e o disponível.
- [x] **Conta fixa pendente** (dia passou sem confirmar) entra na projeção como esperada, no dia de hoje.
- [x] **Contas fixas** (`/casal/fixos`): entradas e saídas, dia do mês, início e fim opcional. Dia 31 cai no último dia em meses curtos.
- [x] **Categorias e diário** (`/casal/categorias`): a conta do diário (soma das médias ÷ dias, arredondada para cima de R$ 5 em R$ 5), uma tabela por categoria (média planejada, por dia, média real dos últimos 3 meses, gasto no mês) e categorias sugeridas, criadas junto com o saldo inicial.
- [x] **Simulação** (`/casal/simulacao`): itens de uma vez, parcelados ou todo mês, de gasto ou de entrada, e "e se o diário fosse X/dia". Mostra um veredito colorido (Viável / Dá, mas fica apertado / Não fecha, com a data em que fica negativo) e o saldo no fim de cada mês, sem e com o plano, em 6, 12 ou 24 meses. Não grava nada.
- [x] **Investimentos** (`/casal/investimentos`): cadastro com taxa % ao mês; guardar (sai do saldo), resgatar (volta) e atualizar o saldo; total investido; projeção de 12 meses; tabela "Quanto guardamos por mês" (renda, guardado e %, como a aba Economia).
- [x] **Início:** o painel "Lançamentos Casal" mostra o saldo de hoje e o do fim do mês nas cores, quanto dá para gastar por dia e as pendências.
- [x] Notificação para a outra pessoa em todas as ações (lançar, confirmar, contas fixas, categorias, investimentos).
- [x] Testes: 19 do motor e 9 dos dados. No navegador (modo demonstração): saldo inicial, médias, contas fixas, lançamentos, confirmar salário, simulação da lua de mel e investimento, sem erros no console.

## Comments

- 11/11/2026: no `npm run dev` apareceu "Quota exceeded … Read requests per minute per user" (o Google permite 60 leituras por minuto). Cada aba era lida numa chamada separada, e às vezes mais de uma vez por tela; com as 6 abas novas do Casal, o limite estourava. Correção em `lib/planilha/google.ts`:
  - leituras pedidas juntas viram um `values:batchGet` só (o Início, que lia ~10 abas, passa a fazer 1 leitura);
  - memória de 5 s por aba (gravar nela apaga a memória; atualizar e excluir sempre releem, para achar a linha certa);
  - a lista de abas é buscada uma vez para pedidos simultâneos, e uma aba inexistente não força recarregar mais que a cada 30 s;
  - 429/503: espera 1,5 s, 3 s, 6 s e 12 s e tenta de novo.
  - Testes: um "Google falso" (`google.test.ts`) roda o contrato inteiro da planilha contra o código do Google e conta as chamadas. O teste de integração com o Google de verdade confirma o `batchGet` com nome de aba com espaço e acento.
