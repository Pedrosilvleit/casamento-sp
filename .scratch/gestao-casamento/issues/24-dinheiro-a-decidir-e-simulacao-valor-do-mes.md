# 24: Dinheiro guardado "a decidir" e simulação pelo valor total do mês

**Status:** ready-for-human (implementado e verificado em 03/12/2026 na desenv, sem commit; NÃO publicar até o Pedro pedir)

## 1. Dinheiro recebido numa caixinha (100% do CDI), sem finalidade

O casal recebeu um dinheiro e guardou numa caixinha. Ele **não** vai para a fatura do buffet por enquanto; querem controlar, conferir e decidir depois.

- Reaproveitar os Investimentos do casal (`casal.ts`, `/casal/investimentos`), sem aba nova.
- Coluna nova `finalidade` **no fim** da aba `Investimentos`: `casamento` | `a_decidir` | `outros`. Vazio (linhas antigas) = `casamento`, para nada mudar no que já existe. Editável a qualquer momento.
- Só `casamento` conta como "cobertura das caixinhas" em Projeções e na Simulação do casamento.
- Em Projeções e Simulação, mostrar à parte "Guardado a decidir: R$ X", com link para os investimentos.
- Conferir que registrar o valor que já está na caixinha não desconta do saldo da conta (verificar o tipo de movimento `saldo`) e dizer no relatório o passo a passo para o Pedro cadastrar.
- Conferir os outros usos do total investido (Início, ciclo): o total do casal continua incluindo tudo.
- Sem calcular rendimento do CDI: o saldo é atualizado à mão, como hoje.

## 2. Simulação do Financeiro: duas formas de informar o pagamento

Hoje o valor digitado é somado à parcela do mês. Deixar escolher:

- **Valor total que vamos dar no mês** (padrão): o valor digitado **é** o pagamento do contrato naquele mês; nada é somado.
- **Extra além da parcela**: o comportamento atual.

Nos dois, os meses seguintes são recalculados pelo saldo que sobra, sem passar do saldo devedor, fechando nos centavos. Valor total menor que a parcela é permitido (as próximas sobem). No último mês do prazo, o que faltar continua aparecendo como pendente, sem sumir da conta.

## Plano

Revisão da versão já feita pela Faisca (sem commit).

### Como funciona para o usuário

**Cadastrar a caixinha** (Casal › Investimentos):
1. "Novo investimento": nome (ex.: Caixinha Nubank), "Para que é este dinheiro" = **A decidir**, salvar.
2. No cartão dela, "Guardar, resgatar ou atualizar saldo".
3. Trocar "O que foi" para **Atualizar saldo atual** (o padrão é "Guardei", que **descontaria da conta**), digitar o valor que está na caixinha, Registrar.
4. Conferir: Total investido inclui o valor; saldo da conta não muda; Projeções e Simulação mostram "Guardado a decidir: R$ X", fora da cobertura.
5. Quando decidirem: "Editar investimento" e trocar a finalidade.

Na produção, só cadastrar depois de publicar. Antes disso não há finalidade e o valor conta como cobertura do casamento.

**Simular** (Financeiro › Simulação): escolher o contrato; "Como informar" (Valor total no mês, padrão, ou Extra além da parcela); valor e data; "Simular pagamento". Ver Resultado e Mês a mês. Nada é gravado.

### O que está certo no diff
- `finalidade` no fim da aba; vazio = casamento; editar sem informar mantém.
- `guardadoPorFinalidade` num lugar só, em centavos, usado por Projeções e Simulação. Início e Investimentos seguem com o total geral.
- Movimento `saldo` é ignorado em `calcularDias` e `resumirMeses`: não mexe na conta.
- Modo total não soma a parcela, respeita o saldo devedor, aceita menos que a parcela e redistribui nos centavos.

### O que ajustar

1. **Último mês (ponto da Lupa: procede).** Hoje a sobra vira parcela no mês seguinte ao prazo e `linha.ultimoMes` é estendido; o teste novo fixa isso (`mesesSeguintes` = 1). Parece prorrogação. Em `modulos/financeiro-projecao.ts`:
   - `Linha.pendente` (centavos). No último mês, a sobra vai para `pendente`, sem criar parcela e sem mudar `ultimoMes` (sai a linha `linha.ultimoMes = ultimo`).
   - `restante` soma `linha.pendente`, para um segundo lançamento no mesmo mês não perder a sobra.
   - Só redistribui se `mes < ultimoMes`; mês depois do prazo não altera nada.
   - `CronogramaCasamento.pendente`; `totalProjetado` = parcelas + pendente. Assim o saldo devedor do último mês mostra a sobra, a cobertura a considera e a média não "cai" por pagar menos (manter `totalCent / meses.length`).
   - `AmortizacaoAplicada.pendente`.
2. **Tela** (`SimuladorCasamento.tsx`):
   - Com `pendente > 0`, o Resultado mostra "**Pendente no fim do prazo (mês): R$ X**". Hoje, com `parcelaDepois` 0, a correção do item 1 sozinha mostraria "quitado".
   - Repetir o aviso abaixo da tabela Mês a mês.
3. **Data depois do prazo** do contrato é ignorada em silêncio: `max` no campo "Quando" = prazo do contrato (só se prazo >= hoje; vencido, só o mês atual).
4. **Mesmo contrato e mês em "total"**: o segundo substitui o primeiro no cálculo, mas os dois ficam na lista. Em `adicionarExtra`, tirar os lançamentos anteriores daquele contrato e mês.

Passos: 1 (com o teste), 2, 3, 4. Sem arquivo novo.

### O que não pode quebrar
- Modo extra e Projeções: mesmos números (`pendente` = 0).
- Linhas antigas de Investimentos continuam como casamento. Se a planilha real tiver anotação manual na coluna F dessa aba, dá `CabecalhoDivergente`: conferir antes de publicar.
- Saldo da conta e ciclo não mudam com a finalidade.

### Testes
- Trocar o caso do último mês: nenhum mês depois do prazo; `pendente` = devido − 100; `totalProjetado` igual ao atual; `mesesSeguintes` = 0; último saldo devedor = pendente.
- Dois lançamentos no último mês: nada some.
- Mês depois do prazo: nada muda.
- `npm test`, `npm run typecheck`, build; conferir a tela em modo memória.

### Dúvidas para os noivos
1. No mês atual, se já pagaram algo, o "Total no mês" é o que **ainda vão dar** (como o cálculo faz hoje) ou inclui o já pago? Sugestão: o que ainda vão dar, e dizer isso no rótulo.
2. A finalidade "Outros" é útil, ou bastam Casamento e A decidir? (O ticket pede as três; fica assim se não disserem nada.)
