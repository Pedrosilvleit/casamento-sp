# 04: Famílias

**What to build:** Na seção Famílias, o Pedro e a Sophia cadastram famílias (nome, lado, observação), ligam convidados a elas pela ficha do convidado, filtram convidados por família e veem em cada família os membros e quantos confirmaram. Excluir uma família deixa os convidados dela sem família. Ver a spec: [../spec.md](../spec.md), histórias 21 e 31 a 36.

**Blocked by:** 03 (Convidados)

**Status:** ready-for-agent

- [ ] Aba `Famílias` com as colunas `id`, `nome`, `lado` (`sophia` | `pedro` | `ambos`), `observacao` (criada se não existir)
- [ ] Lista de famílias com adicionar, editar e excluir (com confirmação)
- [ ] Campo família (opcional) no formulário do convidado, com as famílias cadastradas
- [ ] Filtro por família na lista de convidados
- [ ] Tela da família com os membros e a contagem de confirmados, pendentes e "não vai"
- [ ] Excluir uma família limpa o `familia_id` dos convidados dela, sem apagá-los
- [ ] Testes com a planilha em memória: ligar convidado a uma família, contagem de confirmados por família e exclusão que limpa o vínculo
