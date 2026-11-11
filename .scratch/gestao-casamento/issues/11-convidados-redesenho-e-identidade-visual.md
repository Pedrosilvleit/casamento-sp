# 11: Convidados redesenhada, navegação nova e identidade visual de casamento

**What to build:** Pedidos do Pedro em 11/11/2026, depois de usar o painel. Achou a tela confusa, com informação demais, menus difíceis de achar e cores que "não combinam com casamento". Este ticket refaz a seção Convidados, a navegação e a identidade visual do sistema todo. As outras abas (Início, Famílias, Financeiro, Cortejo) vêm em tickets seguintes, uma por vez.

**Blocked by:** 03 (Convidados), 04 (Famílias)

**Status:** done

## Regra de negócio

- [x] **Criança = até 10 anos = não paga.** Quem tem mais de 10 anos é **adulto** e paga. Acabou o "criança que paga".
  - A coluna `ate_10_anos` continua na planilha e é gravada igual ao tipo (`crianca` → `sim`).
  - Linhas antigas com `tipo = crianca` e `ate_10_anos = nao` passam a ser lidas como adulto.
  - Spec atualizada (seção "Regras de negócio", item Pagante).

## Seção Convidados

- [x] Em vez de 8 caixas de números, a tela tem agora:
  - **Linha de vagas**: pagantes na lista contra os 200 do contrato. A parte cheia são os confirmados e a parte listrada são os que ainda não responderam. Quem "não vai" não entra. Mostra as vagas livres. A linha fica **dourada** a partir de 90% e **vermelha** quando passa de 200, com uma marca no ponto do limite.
  - **Dois blocos: Adultos (pagam) e Crianças (até 10, não pagam).** Saíram os blocos "pagante" e "não pagante", que repetiam essa informação.
- [x] **Lista agrupada por família**: cada família é uma linha com a inicial, o nome, o lado, "x de y confirmados", a **quantidade de pessoas no fim da linha** e uma **setinha que abre** os membros. Aberta, a família mostra também "+ Pessoa nesta família" e "Editar família". Família sem ninguém não aparece aqui (só na aba Famílias). Os convidados sem família vêm depois, numa lista própria.
- [x] **Busca instantânea** (filtra enquanto digita, sem botão) que acha pelo nome da pessoa **ou da família**. Digitar "Medeiros" traz a família inteira. Com filtro ativo, as famílias encontradas já aparecem abertas, e o contador mostra "1/3" quando só parte da família bate com o filtro.
- [x] Filtros viraram **fichas de um toque**: Todos / Confirmados / Pendentes / Não vão, e Todas as idades / Adultos / Crianças.
- [x] Busca e fichas ficam **grudadas no topo** ao rolar a lista.
- [x] Cada convidado tem um **lápis para editar**, além do botão de presença de um toque.
- [x] Ficha do convidado (editar e adicionar):
  - Idade escolhida em dois cartões: **Adulto** (mais de 10 anos, paga) ou **Criança** (até 10 anos, não paga).
  - Família: escolher uma existente ou **"+ Criar nova família…"**, que pede nome e lado e cria a família junto com o convidado.
- [x] O link `/convidados?busca=…` (usado pelo relatório da migração) abre com a busca preenchida.

## Navegação

- [x] **Computador:** barra lateral fixa com o monograma S&P, a data do casamento, as seções com ícones e, no rodapé, Administração, e-mail e Sair.
- [x] **Celular:** barra de abas fixa embaixo (Início, Convidados, Famílias, Financeiro, Cortejo) e uma barra de cima enxuta com o monograma, Administração e Sair.
- [x] Os dois financeiros viraram uma seção só, **Financeiro**, com abas Casamento / Casados no topo.

## Identidade visual

- [x] Paleta: fundo **marfim**, ação principal em **verde-sálvia**, **rosé** para crianças e detalhes, **dourado champanhe** nos destaques. Funciona no tema claro e no escuro.
- [x] Fontes: **Cormorant Garamond** (serifada, com cara de convite) nos títulos e números grandes, **Manrope** no texto.
- [x] Cartões com cantos arredondados e sombra leve, botões em pílula, campos com foco em sálvia.
- [x] Tela de entrada, ícone do app (PWA) e cores do manifest no visual novo.
- [x] As outras abas herdam as cores, as fontes e os botões novos, mas ainda não foram redesenhadas.

## Testes

- [x] Criança é sempre até 10 anos; linha antiga de "criança que paga" é lida como adulto.
- [x] Totais com a divisão dos pagantes em confirmados e sem resposta (para a linha de vagas).
- [x] Agrupamento por família: ordem por nome, família sem membros escondida, convidado com família apagada vai para "sem família".
- [x] Busca pelo nome da família.
- [x] Conferido no navegador, celular e computador, tema claro e escuro, sem erros no console.

## Próximos passos (tickets a abrir, um por aba)

- **Início:** painel mais intuitivo, com pagantes e não pagantes (a linha de vagas pode ser reaproveitada) e menos informação.
- **Famílias:** decidir se a aba continua existindo ou se a lista agrupada em Convidados já basta.
- **Financeiro** e **Cortejo:** redesenhar com o visual novo.

## Comments

- 11/11/2026: este projeto fica como **ambiente de desenvolvimento**, ligado à cópia da planilha. A produção vai ser criada depois, à parte, com acesso à planilha real (ver ticket 10).
