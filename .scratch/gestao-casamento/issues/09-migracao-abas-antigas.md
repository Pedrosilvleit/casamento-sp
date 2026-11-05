# 09: Migração das abas antigas

**What to build:** Numa página de administração, o Pedro ou a Sophia clicam em "Migrar dados da planilha antiga". O sistema copia uma única vez os convidados, os contratos, os pagamentos e o cortejo das abas antigas para as abas novas, cria vazias as que não têm dados (Famílias, Financeiro Casados, Preferências) e mostra um relatório. As abas antigas não são alteradas. Se a migração já foi feita, ela se recusa a rodar de novo. Ver a spec: [../spec.md](../spec.md), seção "Migração (executada uma vez)", com todos os valores exatos.

**Blocked by:** 03 (Convidados), 05 (Financeiro Casamento), 07 (Cortejo)

**Status:** ready-for-agent

- [ ] Página de administração com o botão de migração e uma confirmação antes de rodar
- [ ] Recusa rodar se alguma aba nova já tiver dados, explicando o motivo
- [ ] Convidados: coluna A → adultos, colunas E e F → crianças até 10 anos, todos pendentes e sem família. Tira os espaços sobrando e ignora células vazias, o cabeçalho "Convidados" e as colunas H, I e J
- [ ] Nomes repetidos (sem diferenciar acentos e maiúsculas) entram todos, e o relatório lista as repetições
- [ ] Contratos: Buffet (R$52.000, prazo 25/06/2027, em aberto) e Storymaker (R$600, prazo 30/11/2026, quitado)
- [ ] Pagamentos do Buffet a partir da "Cópia de FINANCEIRO": entrada R$7.800 em 2026-03-01 e as parcelas de março a outubro de 2026 no dia 1 de cada mês, ignorando as de R$0,00
- [ ] Pagamentos do Storymaker: 2026-05-01 R$60, e de 2026-06-01 a 2026-11-01 R$90 por mês
- [ ] Cortejo: o bloco sem título vira "Pais", seguido de Avós, Padrinhos, Demoiselle e Daminha. As observações da coluna D vão para o par da mesma linha. "João Pedro" (terceira pessoa ao lado de Lucia + Mario) vai para a observação. A ordem segue as linhas
- [ ] Relatório final com a quantidade de registros por aba e os nomes repetidos
- [ ] Testes com a reprodução das abas antigas na planilha em memória: 15 crianças, buffet pago R$24.891,44 e saldo R$27.108,56, Storymaker quitado em R$600, bloco "Pais" com Eli + Noivo e Junior + Ju, observações no par certo, aviso de repetidos, abas antigas intactas e recusa na segunda execução
