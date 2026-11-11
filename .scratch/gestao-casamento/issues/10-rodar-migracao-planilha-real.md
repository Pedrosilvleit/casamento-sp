# 10: Rodar a migração na planilha real (humano)

**What to build:** Os dados reais passam a estar nas abas novas da planilha "Casamento Sophia&Pedro", conferidos, e o app aponta para a planilha real. Feito por uma pessoa (Pedro), com o agente ajudando a conferir.

**Blocked by:** 02 (Configurar Google Cloud e Vercel), 09 (Migração das abas antigas)

**Status:** ready-for-human

A migração é feita pelo app, em **⚙ Administração → Migrar dados da planilha antiga** (endereço `/admin`).

Números esperados (lidos da cópia TESTE em 05/11/2026): 200 adultos (inclui 4 "RESERVADO") + 15 crianças; buffet pago R$24.891,44 e saldo R$27.108,56; Storymaker R$600 quitado; cortejo em 7 blocos (Pais, Avós, Padrinhos, Demoiselle, Daminha, Noiva, Pajens e daminhas). Nome repetido conhecido: "Samuel" (adulto na coluna A e criança na coluna F).

- [ ] Ensaiar a migração na **cópia** da planilha e conferir no app: total de convidados, 15 crianças, buffet pago R$24.891,44 e saldo R$27.108,56, Storymaker R$600 quitado e cortejo na ordem certa
- [ ] Revisar a lista de nomes repetidos do relatório e decidir o que fazer com cada um
- [ ] Quando souberem quem são os 4 "RESERVADO": excluir a vaga reservada e adicionar a pessoa (vaga reservada não pode ser renomeada, ver ticket 13)
- [ ] Compartilhar a planilha real com o e-mail da conta de serviço, como editora (se ainda não foi feito)
- [ ] Trocar a variável de ambiente do ID da planilha na Vercel para a planilha real
- [ ] Rodar a migração na planilha real e conferir os mesmos números
- [ ] Confirmar que as abas antigas continuam intactas
- [ ] Avisar a Sophia que o app está pronto para uso

## Comments

- 11/11/2026: decidido que o projeto atual (Vercel + cópia da planilha) fica como **desenvolvimento**. A produção será um projeto separado, criado depois, já apontando para a planilha real. Os passos "trocar a variável do ID da planilha na Vercel" e "rodar a migração na planilha real" valem para esse projeto de produção.
- 11/11/2026 (depois): decidido **um projeto só na Vercel**. Production = branch `main` com a planilha real; Preview = branch `desenv` com a cópia de testes. O passo a passo (compartilhar a planilha real, variáveis por ambiente, OAuth, migração e conferência) está em `scripts/wizard-producao.sh`.
- 11/11/2026 (noite): configurado pelo Claude via Vercel CLI. O projeto `casamento-sp` (criado em 05/11 e já ligado ao GitHub) passou a usar `PLANILHA_ID` da planilha real só em Production e o da cópia só em Preview. Produção redeployada no commit `74cf367`, em https://casamento-sp.vercel.app (o login do Google já aceitava esse endereço). A conta de serviço já era editora da planilha real. A planilha real foi conferida só com leitura: só tem as abas antigas, nenhuma aba nova ainda. Falta o Pedro entrar e rodar a migração em /admin.
