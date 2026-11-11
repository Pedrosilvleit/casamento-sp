# 12: Margem extra de 10% a 15% além dos 200 pagantes

**What to build:** Pedido do Pedro em 11/11/2026: nem todo mundo que é convidado vai, então a lista pode passar dos 200 pagantes do contrato em 10% a 15%. Ver a spec, seção "Regras de negócio", item **Margem extra**.

**Blocked by:** 11 (Convidados redesenhada)

**Status:** done

## Regra

- [x] Limite máximo = capacidade + 15%, **arredondado para cima**: 200 → **230** (30 vagas extras).
- [x] Até 200 pagantes: cadastra normalmente.
- [x] Do 201º ao 230º: aparece uma janela com a mensagem "Já tem cadastrado na lista 200 convidados pagantes (o contrato é de 200). Você vai estar usando uma quantidade extra de 10% a 15% (no máximo 230). Tem certeza?" e os botões **Sim** e **Não**.
  - **Sim:** grava na planilha e atualiza o app.
  - **Não** (ou Esc, ou tocar fora da janela): cancela e não grava nada. O formulário continua preenchido.
- [x] A partir do 231º: recusa, com a mensagem "A lista chegou ao limite de 230 pagantes…".
- [x] Só conta quem ocupa vaga, ou seja, adultos que não disseram "não vou". Cadastrar criança nunca pergunta. Editar um adulto que já ocupava vaga também não. **Criança virando adulto pergunta.**
- [x] Com "+ Criar nova família…", a vaga é conferida **antes** de criar a família, para um "Não" não deixar família solta na planilha.

## Linha de vagas

- [x] O número de "Pagantes na lista" muda de cor depois de 200: **amarelo em 200, indo até vermelho em 230** (a cor é misturada na proporção dos extras usados). A barra e o selo acompanham a mesma cor.
- [x] A barra vai até 230, com uma marca no 200, a faixa da margem extra tracejada e a escala 0 / 200 / 230 embaixo.
- [x] Selos ao lado do número: "X vagas livres" (ou "Contrato cheio" / "Contrato + N") e o status das extras, **"+N extras de 30"**, que vira "Limite de 230 atingido" no máximo.

## Correção de quebra

- [x] O formulário perdia o que tinha sido digitado quando o servidor devolvia um erro: o React 19 limpa os campos ao fim de uma ação `<form action>`. Por isso o "Sim" não conseguia reenviar, porque o nome já estava vazio. Agora o formulário (`componentes/Formulario.tsx`) envia os dados por conta própria e os campos ficam como estavam. Isso vale para todos os formulários do app.

## Testes

- [x] Limite arredondado para cima (200 → 230, 201 → 232, 10 → 12).
- [x] Situações livre / extra / lotado nas bordas (199, 200, 229, 230).
- [x] Criança e "não vai" não ocupam vaga. Edição de quem já ocupava não pergunta; criança virando adulto pergunta.
- [x] Adicionar além de 200 sem confirmação não grava; com confirmação, grava. No 230 recusa mesmo confirmado.
- [x] No navegador (modo demonstração): 20 → 200 sem perguntar; o 201º pergunta; "Não" mantém 200; 12 × "Sim" leva a 212; o 231º é recusado. Sem erros no console.

## Ficou de fora

- Voltar a presença de "não vai" para "pendente" (o toque no botão de presença) faz a pessoa ocupar vaga de novo, mas **não confere o limite**. Com a lista em 230, isso pode passar do máximo. Se for preciso, dá para bloquear esse toque com um aviso.
