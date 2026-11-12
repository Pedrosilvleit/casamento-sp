# 19: Início como dashboard com gráficos e widgets

**What to build:** Pedido do Pedro em 11/11/2026: um dashboard com todas as informações, gráficos coloridos e fáceis de ler, e cada widget podendo ser colocado e tirado do Início. No computador, passar o mouse mostra os valores (como no Power BI).

**Status:** done (publicado na produção em 11/11/2026, commit d01b778)

## Widgets (cada pessoa liga e desliga os seus; salvo na aba Preferências)

| Widget | Forma | Grupo |
|---|---|---|
| Contagem para o casamento | número de destaque | Casamento |
| Convidados em números (pagantes, não pagantes, confirmados, vagas) | linha de indicadores | Convidados |
| Vagas do buffet | medidor (o mesmo da aba Convidados) | Convidados |
| Respostas | barra segmentada: confirmados / sem resposta / não vão | Convidados |
| Convidados por família | barras horizontais ordenadas (8 maiores + "Outras") | Convidados |
| Contratos: pago e falta | indicadores + medidor total + um medidor por contrato | Financeiro |
| Pagamentos por mês | colunas (últimos 12 meses, mês atual destacado) | Financeiro |
| Casal hoje | saldo de hoje e fim do mês (cores da planilha) + medidor do diário | Lançamentos Casal |
| Saldo projetado | linha de 12 meses, marcador com a cor da faixa | Lançamentos Casal |
| Gastos do mês por categoria | barras horizontais ordenadas | Lançamentos Casal |
| Investimentos | indicadores + colunas do guardado por mês | Lançamentos Casal |
| Últimos avisos | lista | Casamento |

- [x] Cada widget tem um **×** para esconder. "Personalizar o painel" lista todos por grupo, com chaves liga/desliga, e mostra quantos estão escondidos.
- [x] Grade de 6 colunas no computador (widgets inteiros, de meia largura ou de um terço) e uma coluna no celular.

## Gráficos (`componentes/Graficos.tsx`, sem biblioteca)

- [x] Seguem o guia de visualização (skill dataviz): forma escolhida antes da cor; barras de no máximo 24px com ponta arredondada de 4px; linha de 2px com preenchimento de 10%; grade discreta; 2px entre segmentos; anel de 2px nos marcadores.
- [x] Cores das séries: azul, laranja e água, a paleta de referência **validada** com `validate_palette.js` no tema claro (cartão branco) e no escuro (`#211f1d`): todos os critérios passam. O aviso de contraste do tom água no tema claro é coberto pela "Ver em tabela" e pelos rótulos.
- [x] **Dica ao passar o mouse** (e ao focar pelo teclado) em toda barra, coluna, segmento e medidor: o valor em destaque e o nome em seguida. Na linha, uma **régua vertical** acha o mês mais próximo do mouse.
- [x] Todo gráfico tem **"Ver em tabela"**, com os mesmos números (a informação nunca depende só da cor ou do mouse). Há legenda quando existe mais de uma série.
- [x] Números de destaque em fonte sem serifa (Manrope). Os eixos usam valores curtos ("R$ 10 mil"), e com pouco espaço os rótulos de mês aparecem salteados.
- [x] `lib/formato-grafico.ts`: a formatação é usada no servidor e no navegador.

## Dados

- [x] `modulos/painel.ts` (testado): ranking com "Outros", convidados por família (com confirmados), soma por mês (preenchendo os meses vazios), gastos do mês por categoria e contagem das respostas.
- [x] `montarInicio` carrega tudo de uma vez: com a leitura em lote do ticket 18, vira poucas chamadas ao Google.

## Testes

- [x] 5 testes novos dos cálculos do painel; preferências atualizadas para os widgets novos.
- [x] No navegador (modo demonstração, com dados de exemplo): computador e celular, tema claro e escuro, dica na barra e na linha, esconder pelo ×. Sem erros no console.
