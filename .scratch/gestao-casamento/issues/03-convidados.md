# 03: Convidados

**What to build:** Na seção Convidados, o Pedro e a Sophia veem a lista de convidados, buscam pelo nome, filtram, mudam a presença com um toque, adicionam, editam e excluem convidados, e acompanham os totais e as vagas restantes dos 200 pagantes contratados. Tudo é gravado na aba `Convidados`. Ver a spec: [../spec.md](../spec.md), histórias 17 a 30, e as seções "Esquema das abas novas" e "Regras de negócio".

**Blocked by:** 01 (Esqueleto: login, PWA e acesso à planilha)

**Status:** ready-for-agent

- [ ] Aba `Convidados` com as colunas `id`, `nome`, `tipo`, `ate_10_anos`, `familia_id`, `presenca`, `data_resposta`, `observacao` (criada se não existir)
- [ ] Lista de convidados com busca por nome que não diferencia acentos nem maiúsculas
- [ ] Filtros por presença (pendente, confirmado, não vai) e por tipo (adulto, criança)
- [ ] Um toque na presença faz o ciclo pendente → confirmado → não vai → pendente
- [ ] `data_resposta` recebe a data de hoje ao ir para confirmado ou não vai e é limpa ao voltar para pendente
- [ ] Formulário para adicionar e editar (nome, tipo, "até 10 anos (não paga)", observação). O campo família fica para o ticket 04
- [ ] Exclusão com confirmação, que apaga a linha da planilha
- [ ] Totais: adultos, crianças, pagantes, não pagantes, vagas restantes (200 − pagantes com presença diferente de "não vai")
- [ ] Alerta quando os pagantes passam de 200
- [ ] A capacidade de 200 é uma constante do sistema
- [ ] Testes com a planilha em memória e data injetável, cobrindo: ciclo de presença e data da resposta, busca sem acentos, filtros, cálculo de pagantes e vagas (pendente conta, "não vai" não conta, criança até 10 anos não conta) e alerta de capacidade
