# 07: Cortejo

**What to build:** Na seção Cortejo, o Pedro e a Sophia veem os pares organizados por bloco (Pais, Avós, Padrinhos, Demoiselle, Daminha…) na ordem de entrada. Podem adicionar, editar e excluir pares (inclusive com uma só pessoa), escrever observações e mudar a ordem com setas ↑ ↓. Os nomes são texto livre. Ver a spec: [../spec.md](../spec.md), histórias 53 a 58.

**Blocked by:** 01 (Esqueleto: login, PWA e acesso à planilha)

**Status:** done

- [x] Aba `Cortejo` com as colunas `id`, `bloco`, `ordem`, `pessoa_1`, `pessoa_2`, `observacao`
- [x] Visualização agrupada por bloco, na ordem de entrada (`ordem` global)
- [x] Adicionar, editar e excluir (com confirmação) pares. `pessoa_2` pode ficar vazia
- [x] Setas ↑ ↓ trocam a posição de um par com o vizinho. Mover o primeiro para cima ou o último para baixo não faz nada
- [x] Um par novo entra no fim do bloco escolhido
- [x] Testes com a planilha em memória: ordenação por bloco, troca de posição, limites (primeiro e último) e par com uma pessoa
