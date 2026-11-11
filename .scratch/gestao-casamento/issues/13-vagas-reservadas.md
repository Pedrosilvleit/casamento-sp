# 13: Vagas RESERVADO

**What to build:** Pedido do Pedro em 11/11/2026. Algumas vagas da lista são de pessoas que ainda não sabemos quem são, porque estamos esperando o ok dos pais. Elas entram na lista como "RESERVADO" para manter o controle das vagas. Ver a spec, seção "Regras de negócio", item **Vaga reservada**.

**Blocked by:** 11 (Convidados redesenhada), 12 (Margem extra)

**Status:** done

## Regra

- [x] **Uma vaga é reservada quando o nome é "RESERVADO"** (sem diferenciar maiúsculas e acentos). Não há coluna nova na planilha. Assim, as 4 linhas RESERVADO que vêm da migração já são vagas reservadas.
- [x] Vaga reservada conta como convidado normal: ocupa vaga de pagante se for adulto e entra na margem extra (ticket 12).
- [x] Ao **adicionar**, há a caixa **"Vaga reservada"**. Marcada, o campo nome fica travado em "RESERVADO" e o nome digitado é ignorado. Idade, família e observação podem ser escolhidas.
- [x] Num convidado **já cadastrado**, a caixa aparece **desligada**, com a explicação: para reservar, é preciso excluir o convidado e adicionar uma nova vaga marcando a opção. O servidor também recusa essa mudança.
- [x] Não dá para cadastrar ou renomear alguém como "RESERVADO" sem marcar a caixa (mensagem de erro).
- [x] Na **vaga reservada já cadastrada**, só a **observação** pode ser alterada. O formulário mostra só esse campo, e o servidor ignora qualquer outro.
- [x] Quando souberem quem é: excluir a vaga ("Excluir vaga reservada") e adicionar a pessoa.

## Visual

- [x] Na lista geral, o nome RESERVADO aparece com um **marca-texto vermelho**, e a linha tem um fundo rosado.
- [x] No lugar do botão de presença, a vaga mostra o selo tracejado **"Vaga reservada"**. Não há pessoa para confirmar ainda.
- [x] A página da vaga mostra o título "RESERVADO" com o marca-texto e o aviso de que só a observação muda.
- [x] A nota da linha de vagas informa quantas vagas estão reservadas.

## Testes

- [x] Marcada como reservada, entra como "RESERVADO" mesmo com outro nome digitado ou com o nome vazio, e conta como pagante.
- [x] O nome "RESERVADO" sem a caixa é recusado.
- [x] Um convidado cadastrado não vira reservado, nem por renomear, nem pela caixa.
- [x] Na vaga reservada, só a observação muda (nome, idade e família ficam como estavam).
- [x] As linhas RESERVADO da migração são reconhecidas.
- [x] No navegador (modo demonstração): 4 marca-textos depois da migração; adicionar uma vaga reservada leva a 5; a caixa fica desligada num convidado comum; a vaga reservada só tem o campo observação e grava; o nome "reservado" sem marcar a caixa dá erro. Sem erros no console.
