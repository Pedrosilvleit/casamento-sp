# 14: Vagas de fornecedores

**What to build:** Pedido do Pedro em 11/11/2026. Algumas vagas da lista são de fornecedores (fotógrafo, cerimonial, banda…). Elas contam como convidados, mas precisam aparecer destacadas. Ver a spec, seção "Regras de negócio", item **Fornecedor**.

**Blocked by:** 11 (Convidados redesenhada)

**Status:** done

## Regra

- [x] Coluna nova **`fornecedor`** (`sim` / `nao`) no **fim** da aba `Convidados`.
- [x] Fornecedor conta como convidado normal: entra nos totais e, se for adulto, ocupa vaga de pagante e entra na margem extra (ticket 12).
- [x] Caixa **"Fornecedor"** no formulário. Diferente da vaga reservada, pode ser **marcada e desmarcada em qualquer convidado, a qualquer momento**.
- [x] A vaga reservada continua só com a observação editável (ticket 13). Fornecedor pode ser marcado ao criar a vaga reservada.

## Visual

- [x] Nome com **marca-texto verde-água bem clarinho** na lista, na família e na página do convidado, mais a etiqueta "Fornecedor".
- [x] Se a vaga for reservada e de fornecedor ao mesmo tempo, o nome fica com o marca-texto vermelho e a etiqueta "Fornecedor" aparece embaixo.
- [x] A nota da linha de vagas informa quantas vagas são de fornecedores.

## Coluna nova em aba que já existe

- [x] A camada da planilha agora **completa sozinha o cabeçalho** quando uma versão nova do sistema acrescenta colunas **no fim** de uma aba (`faltamColunasNoFim` em `lib/planilha/comum.ts`). Vale para a planilha em memória e para o Google.
  - Só completa se o começo do cabeçalho bater e as células onde iriam as colunas novas estiverem **vazias**. Se houver uma coluna manual no lugar, recusa como antes (`CabecalhoDivergente`), sem sobrescrever nada.
  - Na primeira vez que o app abrir a aba Convidados da cópia de testes, a célula de cabeçalho `fornecedor` será escrita no fim. As linhas existentes leem como "não é fornecedor".
- [x] **Regra para o futuro:** colunas novas entram sempre no fim da definição da aba.

## Testes

- [x] Contrato da planilha: completa o cabeçalho de aba antiga e grava na coluna nova; recusa quando há coluna manual no lugar.
- [x] Fornecedor: marcar ao adicionar, marcar e desmarcar ao editar, contar nos totais; aba Convidados antiga ganha a coluna sozinha.
- [x] `npm run test:google`: a aba temporária no Google ganhou a coluna nova sem perder dados.
- [x] No navegador (modo demonstração): adicionar fornecedor, marcar e desmarcar um convidado existente. Sem erros no console.
