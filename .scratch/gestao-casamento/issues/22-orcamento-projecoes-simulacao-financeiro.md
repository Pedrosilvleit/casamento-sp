# 22: Orçamento profundo, projeções mês a mês e simulador no Financeiro

**Status:** done (implementado na desenv em 13/11/2026, ainda não commitado nem publicado)

## Diagnóstico do Conselho (`regras-planilha`, `arquiteto`, `ux-tropical`, `critico-qa`)

1. **Em Lançamentos Casal (`/casal`):** O motor atual (`casal-calculo.ts`, `casal-ciclo.ts` e `/casal/simulacao`) já atende muito bem projeção diária/mensal, planos simulados e ciclo de investimento. Faltavam apenas 2 conexões para fechar o orçamento profundo:
   - Mostrar o acompanhamento **Realizado no mês × Meta mensal (`media_mensal`)** em `/casal/categorias` para todas as categorias com `media_mensal > 0` (mesmo quando `diario === "nao"`);
   - Permitir importar com 1 toque o cronograma de parcelas restantes dos contratos do casamento em `/casal/simulacao`.
2. **Em Financeiro Casamento (`/financeiro-casamento`):** O modelo atual **não atendia** a um orçamento profundo — era apenas uma lista de contratos já fechados com parcela linear isolada. Faltavam:
   - **Teto global do casamento** (`teto_casamento`) e **Meta Orçada (`valor_orcado`) × Contratado (`valor_total`)** por categoria/frente;
   - **Itens Planejados (`situacao: "planejado"`)** para orçar itens ainda não contratados (Vestido, Terno, Alianças, Flores, Lua de Mel, etc.);
   - **Projeção de Desembolso Mês a Mês agregada** até jul/2027 (mostrando o pico mensal, os degraus quando cada contrato termina e a cobertura pelas caixinhas/investimentos do casal);
   - **Simulador do Casamento ("E se…")** em `/financeiro-casamento/simulacao` para simular amortização extra num contrato (ex.: usar 13º no Buffet e ver quanto cai a parcela mensal futura), novas cotações de fornecedores e ativação/desativação de itens planejados, cruzando com o caixa do casal.

---

## 1. Esquema na Planilha (Zero Abas Novas — Colunas Novas no Fim)

1. **Aba `Contratos` (`ABA_CONTRATOS` em `src/modulos/financeiro-casamento.ts`)**:
   - Cabeçalho passa a ser: `["id", "nome", "valor_total", "prazo", "situacao", "observacao", "categoria", "valor_orcado"]`.
   - `Situacao = "planejado" | "em_aberto" | "quitado"`.
   - `categoria`: string opcional (sugestões na UI: `"Buffet & Festa"`, `"Foto & Vídeo"`, `"Decoração & Flores"`, `"Trajes & Beleza"`, `"Música & Cerimônia"`, `"Papelaria & Lembrancinhas"`, `"Lua de Mel"`, `"Casa & Outros"`). Quando vazio nas linhas existentes, tratar na agregação como `"Geral"`.
   - `valor_orcado`: número opcional (`>= 0`, gravado com `.toFixed(2)` quando `> 0`, ou `""` quando `0`/não informado).
   - **Regras de retrocompatibilidade obrigatórias**:
     - Em contratos existentes sem `valor_orcado` (`0`), o `orcadoEfetivo` é o próprio `valorTotal` (evita falso estouro de orçamento no Buffet e Storymaker).
     - `validarContrato`: para `situacao === "em_aberto"` ou `"quitado"`, continua exigindo `valorTotal > 0` e `prazo` válido. Para `situacao === "planejado"`, permite `valorTotal === 0` desde que `valorOrcado > 0` (e se `prazo` vier vazio num planejado, assumir `"2027-06-25"`).
     - Em `resumirContrato`, quando `situacao === "planejado"` e `valorTotal === 0`, o saldo planejado usa `valorOrcado` como referência; manter `totalizar(resumos)` somando apenas contratos fechados (`situacao !== "planejado"`) nos campos `valorTotal`, `pago` e `restante` para **não quebrar os testes existentes em `financeiro-casamento.test.ts` nem os widgets da Tela Inicial**.

2. **Aba `Config Casal` (`ABA_CONFIG_CASAL` em `src/modulos/casal.ts`)**:
   - Ler e gravar a chave opcional `teto_casamento` (número `>= 0` em reais; padrão `0` quando não definido), expondo helper ou ação para salvar o teto do casamento.

---

## 2. Módulo Puro: `src/modulos/financeiro-projecao.ts` (+ testes em `src/modulos/financeiro-projecao.test.ts`)

Criar funções 100% puras em centavos (recebendo `hoje: string` no formato `AAAA-MM-DD`):

1. **`analisarOrcamentoCasamento(resumos: ResumoContrato[], tetoCasamento: number)`**:
   - Calcula:
     - `teto`: `tetoCasamento`
     - `totalOrcado`: soma de `orcadoEfetivo` de todos os itens (onde `orcadoEfetivo = c.valorOrcado > 0 ? c.valorOrcado : c.valorTotal`)
     - `totalContratado`: soma de `valorTotal` dos contratos fechados (`situacao !== "planejado"`)
     - `totalPlanejadoPendente`: soma de `orcadoEfetivo` dos itens com `situacao === "planejado"`
     - `totalComprometido`: `totalContratado + totalPlanejadoPendente`
     - `totalPago`: soma de `pago`
     - `totalFaltaContratos`: soma de `saldo` dos contratos fechados
     - `economiaLiquidaContratos`: nos contratos fechados com `valorOrcado > 0`, soma de `valorOrcado - valorTotal` (positivo = economia frente ao orçado, negativo = estouro)
     - `folgaDoTeto`: se `teto > 0`, `teto - totalComprometido`; se `teto === 0`, `totalOrcado - totalComprometido`
     - `porCategoria`: lista ordenada por maior valor comprometido `{ categoria, orcado, contratado, planejado, comprometido, pago, falta, desvio }`

2. **`projetarCronogramaCasamento(resumos: ResumoContrato[], hoje: string, opcoes?: { incluirPlanejados?: boolean })`**:
   - Para cada contrato ativo (`situacao === "em_aberto"`, e `situacao === "planejado"` quando `incluirPlanejados: true`) com saldo a pagar `> 0`:
     - Se `prazoVencido` (`meses === 0` e `saldo > 0`), aloca 100% do `saldo` no mês atual (`hoje.slice(0, 7)`).
     - Caso contrário, distribui o `saldo` pelos `meses` de `hoje.slice(0, 7)` até `prazo.slice(0, 7)` (inclusive): nos primeiros `meses - 1` meses usa `Math.ceil(saldoCent / meses)` e **no último mês do prazo absorve a diferença de centavos** (`saldoCent - somaAnterior`), garantindo que a soma das parcelas futuras bata 100% no centavo com o `saldo` do contrato e que `saldoDevedorFimMes` termine em `R$ 0,00`.
   - Retorna:
     - `meses`: `{ mes: string, totalMes: number, saldoDevedorFimMes: number, acumuladoProjetado: number, itens: { id: string, nome: string, categoria: string, situacao: Situacao, valor: number }[] }[]`
     - `picoMensal`: `{ mes: string, valor: number } | null`
     - `mediaMensal`: média mensal de desembolso nos meses projetados
     - `totalProjetado`: soma total dos desembolsos futuros

3. **`simularFinanceiroCasamento(resumos: ResumoContrato[], hoje: string, cenario: CenarioSimulacaoCasamento)`**:
   - Permite combinar em memória (sem gravar na planilha):
     - `incluirPlanejados?: boolean`
     - `amortizacoes?: { contratoId: string, mes: string, valorExtra: number }[]` — no mês `mes`, soma `Math.min(valorExtra, saldoRestanteNaqueleMes)` ao desembolso daquele contrato e recalcula as parcelas dos meses seguintes (`mes + 1` até `prazo`) dividindo o novo saldo reduzido pelos meses restantes (com ajuste de centavos no último mês).
     - `novosContratos?: { nome: string, valorTotal: number, entrada?: number, mesInicio: string, prazo: string, categoria?: string }[]` — adiciona contrato hipotético no cronograma.
   - Retorna `{ cronogramaAtual, cronogramaSimulado, comparativoMeses, economiaMediaMensal, reducaoPicoMensal, novoTotalComprometido }`.

---

## 3. Rotas, Sub-abas e UX Tropical (`ux-tropical`)

### 3.1. Layout de Sub-abas em `src/app/(painel)/financeiro-casamento/layout.tsx`
Criar `layout.tsx` usando `<Abas abas={ABAS_FINANCEIRO} rotulo="Financeiro do Casamento" />` (de `src/componentes/Menu.tsx`, com pílula dourada deslizante):
1. **Contratos** (`/financeiro-casamento`, `exato: true`)
2. **Orçamento** (`/financeiro-casamento/orcamento`)
3. **Projeções** (`/financeiro-casamento/projecoes`)
4. **Simulação** (`/financeiro-casamento/simulacao`)

### 3.2. Melhorias em `/financeiro-casamento` (Contratos) e `/financeiro-casamento/[id]`
- No formulário de Novo Contrato e Editar Contrato (`FormNovoContrato.tsx`, `page.tsx`, `[id]/page.tsx`, `acoes.ts`):
  - Adicionar campos `Categoria` (`select` ou `datalist` com as categorias sugeridas), `Valor orçado / estimado (R$)` e permitir `Situação`: `Em aberto`, `Planejado (ainda sem contrato)` e `Quitado`.
  - Adicionar filtro rápido com `<Fichas />` no topo da lista de contratos: `Todos`, `Em aberto`, `Planejados`, `Quitados`.
  - Quando um contrato tem `valorOrcado > 0` e está fechado (`em_aberto` ou `quitado`), mostrar selo discreto de economia (`Economia de R$ X`, verde) ou acima do orçado (`+R$ X sobre o orçado`, vermelho). Quando `situacao === "planejado"`, mostrar etiqueta tracejada dourada `Planejado`.

### 3.3. Nova Tela `/financeiro-casamento/orcamento/page.tsx`
- **Cabeçalho `.titulo-pagina`**: `<p className="sobretitulo">Financeiro · Casamento</p><h1>Orçamento</h1>` + formulário recolhível `<details className="editar-recolhido">` para definir/editar o **Teto do casamento (`teto_casamento`)**.
- **Bloco 1 — Saúde do Orçamento (`.cartao`)**:
  - 4 tiles `.indicadores`:
    1. `.indicador-ouro`: **Teto / Orçado** (`teto > 0 ? teto : totalOrcado`)
    2. `.indicador-pk`: **Comprometido** (`Contratado + Planejado`)
    3. `.indicador-pago`: **Já pago** (`totalPago`)
    4. `.indicador-pago` (se `folgaDoTeto >= 0`) ou `.indicador-falta` (se `< 0`): **Folga / Estouro da meta**
  - `<BarraSegmentada />` (de `src/componentes/Graficos.tsx`) com 3 fatias: `Pago` (`serie-3` verde), `Falta dos contratos` (`serie-2` laranja) e `Planejado` (`serie-neutra` dourado).
- **Bloco 2 — Orçado × Comprometido por Categoria (`.cartao`)**:
  - Lista `.lista-medidores` com `<Medidor />` por categoria + chip de desvio/economia e tabela resumo.
- **Bloco 3 — Itens Planejados ("Outros gastos")**:
  - Lista dos itens com `situacao === "planejado"` e link rápido para editar/fechar contrato em `/financeiro-casamento/[id]`.

### 3.4. Nova Tela `/financeiro-casamento/projecoes/page.tsx` (`TelaProjecoes.tsx`)
- Carrega no servidor os contratos/pagamentos e também os dados resumidos do Casal (`carregarCasal` / `totalInvestido` / resumo mensal).
- Toggle `<Fichas />` no topo: `Só contratos fechados` | `Com itens planejados`.
- **3 Tiles de Fluxo**:
  1. **Média por mês até o fim dos prazos** (`mediaMensal`);
  2. **Mês mais pesado (Pico)** (`picoMensal`);
  3. **Cobertura das Caixinhas do Casal** (`totalInvestido` vs. `totalProjetado` restante, mostrando `%` coberto).
- **Gráfico de Desembolso Mês a Mês**: `<Colunas />` (`serie="serie-2"`, `formato="reais"`, `rotuloValor="previstos no mês"`) + `<TabelaDados />`.
- **Cronograma Detalhado Mês a Mês (`.dias-casal`)**:
  - Linhas expansíveis `<details className="dia">` mostrando no `<summary>` o mês (`nov/26`), quantidade de itens, `Total previsto no mês`, `Saldo devedor ao fim do mês` e, ao abrir (`.dia-detalhe`), a parcela prevista de cada contrato naquele mês.

### 3.5. Nova Tela `/financeiro-casamento/simulacao/page.tsx` (`SimuladorCasamento.tsx`)
- Layout `.simulador` (1 coluna no mobile, 2 colunas no desktop):
  - **Construtor de Cenários (`.simulador-plano`)**:
    1. Checkbox/toggle para **Incluir itens planejados** na projeção;
    2. **Simular amortização / pagamento extra** num contrato aberto (escolhe o contrato, o mês e o valor extra — ex.: "Abater R$ 5.000 no Buffet em 2026-12" — podendo adicionar à lista de simulações);
    3. **Simular novo fornecedor / cotação** (nome, valor total, entrada, prazo).
  - **Cartão `.veredito`** (`aria-live="polite"`):
    - Mostra lado a lado: **Média mensal atual vs. Com a simulação** (destacando quanto cai ou sobe a parcela mensal média), **Pico mensal atual vs. Simulado**, e nos contratos amortizados mostra **Parcela mensal antes → Parcela mensal depois da amortização**.
  - **Tabela Comparativa Mês a Mês (`.simulador-meses`)**:
    - `Mês`, `Desembolso atual`, `Com a simulação`, `Diferença` e `Saldo devedor fim do mês`.

### 3.6. Complementos em `/casal/categorias` e `/casal/simulacao`
- Em `/casal/categorias`: nas categorias de saída com `mediaMensal > 0` (mesmo quando `diario === "nao"`), exibir na linha da categoria o gasto realizado no mês atual vs. a meta `mediaMensal` com `<Medidor />`.
- Em `/casal/simulacao`: passar para o `Simulador.tsx` os compromissos futuros dos contratos do casamento (ou um botão rápido "+ Incluir parcelas dos contratos do casamento") para adicionar com 1 clique os contratos em aberto na lista de planos simulados do casal.

---

## 4. Regras Visuais e Técnicas Inegociáveis

1. **Paleta Pôr do Sol Tropical (Claro / Escuro / Auto)**: usar exclusivamente os tokens CSS de `src/app/globals.css` (`--bg`, `--surf`, `--surf2`, `--borda`, `--texto`, `--suave`, `--ouro`, `--ouro-suave`, `--primaria`, `--pink-suave`, `--verde`, `--verde-fundo`, `--vermelho`, `--vermelho-fundo`, `--alerta-fundo`, `--alerta-txt`). Zero cores hex/rgb soltas em componentes.
2. **Tipografia**: títulos e cifras em `Cormorant Garamond` com `font-variant-numeric: lining-nums tabular-nums`; rótulos em `Manrope` caixa alta (`0.66rem`, peso 800, `letter-spacing: 0.14em`).
3. **Mobile-first / iPhone Safari**: inputs com `font-size: max(16px, 1em)`, `min-width: 0`; qualquer modal usa `createPortal(..., document.body)`.
4. **Segurança e Arquitetura**: toda página e server action chama `exigirUsuario()` antes de tudo; todo acesso à planilha passa por `obterPlanilha()`.
5. **Verificação final obrigatória**: `npm test` (todos os testes antigos + os novos testes de `financeiro-projecao.test.ts` passando) e `npm run typecheck` sem erros.

