# 16: Migração parou no Cortejo (nome de aba repetido)

**What to build:** Bug na produção em 11/11/2026. Ao clicar em "Migrar" na planilha real, apareceu: `Invalid requests[0].addSheet: A sheet with the name "Cortejo" already exists`.

**Status:** done

## Causa

- O Google **não aceita duas abas com o mesmo nome mudando só maiúsculas**. A planilha já tem a aba antiga `cortejo`, e o app tentava criar a dele, `Cortejo`.
- A planilha em memória dos testes diferenciava maiúsculas, por isso os testes não pegaram.
- A migração grava por partes. Na planilha real, ela já tinha gravado **Convidados (215)**, **Contratos (2)** e **Financeiro Casamento (16 pagamentos)** antes de parar. A cópia de testes estava no mesmo estado desde 05/11. A tela de Cortejo também teria dado o mesmo erro na planilha do Google.

## Correção

- [x] A aba de cortejo do app virou **"Ordem do cortejo"**. Teste garante que nenhuma aba nova colide com as antigas (`lista de convidados`, `FINANCEIRO`, `Cópia de FINANCEIRO`, `cortejo`, `Planilha Gastos 2026`).
- [x] A planilha em memória agora recusa nome de aba repetido mudando só maiúsculas, igual ao Google (teste no contrato da planilha).
- [x] Migração **por partes** (convidados, financeiro, cortejo): a parte já feita é pulada. Rodar de novo completa o que faltou, sem duplicar. Só recusa quando tudo já foi feito.
- [x] A migração cria todas as abas novas **antes** de gravar. Se o Google recusar alguma, nada é gravado.
- [x] Tela de Administração com textos mais claros: "Trazer os dados para o app", explicando que os dados vêm **desta mesma planilha** (as abas que vocês usam hoje), que essas abas não mudam e que dá para rodar de novo.
- [x] Ensaio no Google de verdade, na cópia: pulou convidados e financeiro (continuam 215, sem duplicar) e completou o cortejo com 23 pares em 7 blocos.

## Falta (Pedro)

- [ ] Na produção, em ⚙ Administração, clicar em **"Trazer os dados para o app"** de novo. Deve completar só o cortejo.
