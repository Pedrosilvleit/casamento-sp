# 05: Financeiro Casamento

**What to build:** Na seção Financeiro Casamento, o Pedro e a Sophia veem os contratos (por exemplo, Buffet e Storymaker) com valor total, prazo e situação. Para cada contrato, veem o total pago, o saldo devedor, os meses restantes e o valor mensal necessário até o prazo, além do histórico de pagamentos. Podem registrar, editar e excluir pagamentos e contratos. Os saldos são sempre calculados a partir dos pagamentos. Ver a spec: [../spec.md](../spec.md), histórias 37 a 46, e a seção "Regras de negócio".

**Blocked by:** 01 (Esqueleto: login, PWA e acesso à planilha)

**Status:** ready-for-agent

- [ ] Aba `Contratos` com as colunas `id`, `nome`, `valor_total`, `prazo`, `situacao`, `observacao`
- [ ] Aba `Financeiro Casamento` com as colunas `id`, `data`, `contrato_id`, `tipo` (`entrada` | `parcela`), `valor`, `observacao`
- [ ] Cadastro, edição e exclusão (com confirmação) de contratos e de pagamentos
- [ ] Por contrato: pago, saldo (= valor total − soma dos pagamentos), meses restantes, valor mensal necessário e histórico em ordem de data
- [ ] Meses restantes = do mês atual até o mês do prazo, contando os dois. O mês atual só sai da conta quando termina, mesmo que já tenha recebido pagamento
- [ ] Valor mensal necessário = saldo ÷ meses restantes, arredondado para cima no centavo. Saldo ≤ 0 → 0, e o contrato aparece como quitado. Prazo vencido com saldo → alerta, e o valor mensal é o saldo inteiro
- [ ] Totais gerais: pago e restante somando todos os contratos
- [ ] Testes com a planilha em memória e data injetável. Cenário-chave: buffet de R$52.000 com os pagamentos da spec (R$24.891,44), prazo 25/06/2027 e hoje em novembro de 2026 → saldo R$27.108,56, 8 meses, R$3.388,57/mês. Também cobrir: pagamento no mês atual não muda os meses restantes, virada de mês, saldo zerado e prazo vencido
