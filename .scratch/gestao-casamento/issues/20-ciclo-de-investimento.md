# 20: Quanto dá para investir neste ciclo

**What to build:** Pedido do Pedro em 12/11/2026, inspirado numa aula da "Planilha do Breno" (curso fechado, não deu para ver; as regras vieram por escrito). Antes de tirar dinheiro da conta e guardar numa caixinha, saber quanto dá para guardar sem a conta ficar abaixo de um mínimo até o próximo dinheiro entrar.

**Status:** done (publicado na produção em 12/11/2026, commit 02ec686)

## Regras

- **Ciclo** = de hoje até a véspera da próxima entrada que marca o ciclo. O marco é uma conta fixa de entrada escolhida (ex.: salário); sem escolha, vale a próxima entrada fixa qualquer. Se o marco escolhido foi apagado, usa qualquer entrada e avisa.
- A próxima entrada é a primeira **depois de hoje** ainda não confirmada no mês dela (mesma regra da projeção: salário pendente já conta hoje; salário confirmado antes não fecha o ciclo).
- Sem entrada fixa futura: avisa "cadastre a próxima entrada", não inventa data. Sem projeção cobrindo o ciclo (saldo inicial não informado): não recomenda.
- **Menor saldo do ciclo**: o menor saldo diário da projeção que já existe (`calcularDias`), com o dia.
- **Reserva mínima**: valor único, salvo na aba Config Casal (chave `reserva_minima`, padrão 0). O marco fica na chave `marco_ciclo`. Nenhuma coluna nova.
- **Sugestão** = menor saldo − reserva, arredondada para baixo em reais inteiros. Zero ou menos: "sem folga neste ciclo". Nunca deixa o menor saldo abaixo da reserva (investir hoje baixa todos os dias seguintes no mesmo valor).
- Aportes já feitos entram na projeção como saída da conta, então não são recomendados de novo; o cartão mostra quanto já foi guardado desde a entrada anterior.

## Onde aparece

- [x] **Investimentos**: cartão com menor saldo e dia, reserva, quanto pode investir e o saldo no fim do ciclo investindo; campo "E se investir hoje" com alerta ao vivo; "Ajustar reserva e ciclo" ali mesmo.
- [x] Formulário de aporte: alerta enquanto digita (amarelo se fura a reserva, vermelho se a conta fica negativa) e, ao registrar um aporte que deixa a conta negativa no ciclo, a janela "O saldo vai ficar negativo… Guardar mesmo assim?". Só alerta, não bloqueia.
- [x] **Simulação**: o mesmo cartão, recalculado sobre o saldo com o plano a cada mudança. O plano ganhou o tipo **Guardar** (caixinha, CDB: sai da conta).
- [x] Correção junto: item do plano com data de hoje era ignorado na simulação; agora conta.

## Escolher o dia de guardar e dica (pedido de 12/11/2026)

- [x] O cartão tem **Quando guardar** (data, com atalhos "Hoje" e "Quando o salário cair"). O ciclo passa a começar no dia escolhido: guardar no dia do salário olha até a véspera do salário seguinte, já com o salário na conta. Os dias antes do dia escolhido não contam (o dinheiro ainda está na conta).
- [x] O alerta do formulário de aporte e a confirmação no servidor usam o ciclo do dia do aporte.
- [x] **Dica** (pop-up): testa cada dia de hoje até o dia da próxima entrada e aponta o dia em que dá para guardar mais; "Usar 20/11" aplica a data. Não procura além da próxima entrada, porque esperar sempre acumula e pareceria melhor. Traz também três dicas gerais (guardar quando o dinheiro entra, valor fixo, reserva com resgate no mesmo dia).

## Código

- `src/modulos/casal-ciclo.ts`: `analisarCiclo`, `avaliarAporte`, `proximaEntrada`, `melhorDiaParaGuardar` (funções puras, servidor e navegador). Testes em `casal-ciclo.test.ts` (virada de ano, reserva maior que o menor saldo, saldo já negativo, aporte já feito, marco escolhido e apagado, salário recebido ou pendente, dados incompletos).
- `src/modulos/casal.ts`: `lerAjustesCiclo`, `salvarAjustesCiclo`, `dadosDoCiclo`, `cicloDeHoje`.
- `src/app/(painel)/casal/CartaoCiclo.tsx`: `CartaoCiclo`, `AvisoAporte`, `useCiclo` e a janela da dica.
