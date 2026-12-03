import {
  CATEGORIA_GERAL,
  categoriaDoContrato,
  orcadoEfetivo,
  type ResumoContrato,
  type Situacao,
} from "./financeiro-casamento";

/**
 * Orçamento, projeção mês a mês e simulação ("E se…") do Financeiro Casamento.
 * Tudo puro e em centavos por dentro; recebe `hoje` (AAAA-MM-DD) para ser testável.
 */

const centavos = (valor: number) => Math.round(valor * 100);
const reais = (cent: number) => cent / 100;

/** "2026-11" + n meses → "AAAA-MM". */
function somarMeses(mes: string, n: number): string {
  const [ano, m] = mes.split("-").map(Number);
  const total = ano * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** Meses de `de` até `ate`, contando os dois (0 se `ate` vem antes). */
function mesesEntre(de: string, ate: string): number {
  const [a1, m1] = de.split("-").map(Number);
  const [a2, m2] = ate.split("-").map(Number);
  return Math.max(0, a2 * 12 + m2 - (a1 * 12 + m1) + 1);
}

const fechado = (r: ResumoContrato) => r.contrato.situacao !== "planejado";

// ---------- orçamento ----------

export interface OrcamentoCategoria {
  categoria: string;
  /** Soma do orçado efetivo (orçado; sem ele, o valor do contrato). */
  orcado: number;
  /** Valor dos contratos fechados. */
  contratado: number;
  /** Orçado dos itens planejados (ainda sem contrato). */
  planejado: number;
  /** Contratado + planejado. */
  comprometido: number;
  pago: number;
  /** Quanto falta pagar dos contratos fechados. */
  falta: number;
  /** Orçado − comprometido: positivo = economia, negativo = estouro. */
  desvio: number;
}

export interface AnaliseOrcamento {
  teto: number;
  totalOrcado: number;
  totalContratado: number;
  totalPlanejadoPendente: number;
  totalComprometido: number;
  totalPago: number;
  totalFaltaContratos: number;
  /** Nos contratos fechados com orçado: orçado − valor do contrato (positivo = economia). */
  economiaLiquidaContratos: number;
  /** Teto (ou o orçado, sem teto) − comprometido. Negativo = estouro. */
  folgaDoTeto: number;
  /** Do maior comprometido para o menor. */
  porCategoria: OrcamentoCategoria[];
}

export function analisarOrcamentoCasamento(resumos: ResumoContrato[], tetoCasamento: number): AnaliseOrcamento {
  const teto = Math.max(0, tetoCasamento);
  const grupos = new Map<string, { orcado: number; contratado: number; planejado: number; pago: number; falta: number }>();
  let economia = 0;

  for (const r of resumos) {
    const c = r.contrato;
    const nome = categoriaDoContrato(c);
    const g = grupos.get(nome) ?? { orcado: 0, contratado: 0, planejado: 0, pago: 0, falta: 0 };
    const orcado = centavos(orcadoEfetivo(c));
    g.orcado += orcado;
    g.pago += centavos(r.pago);
    if (fechado(r)) {
      g.contratado += centavos(c.valorTotal);
      g.falta += r.quitado ? 0 : centavos(r.saldo);
      if (c.valorOrcado > 0) economia += centavos(c.valorOrcado) - centavos(c.valorTotal);
    } else {
      g.planejado += orcado;
    }
    grupos.set(nome, g);
  }

  const porCategoria = [...grupos].map(([categoria, g]) => ({
    categoria,
    orcado: reais(g.orcado),
    contratado: reais(g.contratado),
    planejado: reais(g.planejado),
    comprometido: reais(g.contratado + g.planejado),
    pago: reais(g.pago),
    falta: reais(g.falta),
    desvio: reais(g.orcado - g.contratado - g.planejado),
  }));
  porCategoria.sort((a, b) => b.comprometido - a.comprometido || a.categoria.localeCompare(b.categoria, "pt-BR"));

  const soma = (f: (g: { orcado: number; contratado: number; planejado: number; pago: number; falta: number }) => number) =>
    [...grupos.values()].reduce((t, g) => t + f(g), 0);
  const orcadoCent = soma((g) => g.orcado);
  const comprometidoCent = soma((g) => g.contratado + g.planejado);

  return {
    teto,
    totalOrcado: reais(orcadoCent),
    totalContratado: reais(soma((g) => g.contratado)),
    totalPlanejadoPendente: reais(soma((g) => g.planejado)),
    totalComprometido: reais(comprometidoCent),
    totalPago: reais(soma((g) => g.pago)),
    totalFaltaContratos: reais(soma((g) => g.falta)),
    economiaLiquidaContratos: reais(economia),
    folgaDoTeto: reais((teto > 0 ? centavos(teto) : orcadoCent) - comprometidoCent),
    porCategoria,
  };
}

// ---------- cronograma mês a mês ----------

export interface ItemMesProjetado {
  id: string;
  nome: string;
  categoria: string;
  situacao: Situacao;
  valor: number;
}

export interface MesProjetado {
  mes: string;
  totalMes: number;
  /** Quanto ainda falta pagar depois deste mês. */
  saldoDevedorFimMes: number;
  /** Soma do que foi desembolsado do mês atual até este. */
  acumuladoProjetado: number;
  itens: ItemMesProjetado[];
}

export interface CronogramaCasamento {
  meses: MesProjetado[];
  picoMensal: { mes: string; valor: number } | null;
  mediaMensal: number;
  /** Inclui o `pendente`. */
  totalProjetado: number;
  /** O que sobra sem parcela depois do último mês do prazo (só na simulação). */
  pendente: number;
}

/** Um contrato no cronograma: parcelas por mês, em centavos. */
interface Linha {
  id: string;
  nome: string;
  categoria: string;
  situacao: Situacao;
  /** Último mês para pagar (o mês do prazo). */
  ultimoMes: string;
  parcelas: Map<string, number>;
  /** Centavos que ficaram sem pagar no último mês. */
  pendente?: number;
}

/**
 * Divide `saldoCent` pelos meses de `inicio` até `ultimoMes`: os primeiros levam o valor
 * arredondado para cima e o último absorve a diferença de centavos (a soma bate no centavo).
 */
function distribuir(saldoCent: number, inicio: string, ultimoMes: string): Map<string, number> {
  const parcelas = new Map<string, number>();
  if (saldoCent <= 0) return parcelas;
  const meses = mesesEntre(inicio, ultimoMes);
  if (meses <= 1) {
    parcelas.set(inicio, saldoCent);
    return parcelas;
  }
  const base = Math.ceil(saldoCent / meses);
  let restante = saldoCent;
  for (let i = 0; i < meses; i++) {
    const valor = i === meses - 1 ? restante : Math.min(base, restante);
    if (valor > 0) parcelas.set(somarMeses(inicio, i), valor);
    restante -= valor;
  }
  return parcelas;
}

function linhasDosContratos(resumos: ResumoContrato[], hoje: string, incluirPlanejados: boolean): Linha[] {
  const mesAtual = hoje.slice(0, 7);
  const linhas: Linha[] = [];
  for (const r of resumos) {
    const { contrato } = r;
    const ativo = contrato.situacao === "em_aberto" || (incluirPlanejados && contrato.situacao === "planejado");
    if (!ativo || r.quitado) continue;
    const saldoCent = centavos(r.saldo);
    if (saldoCent <= 0) continue;
    const vencido = r.prazoVencido || r.meses === 0;
    const ultimoMes = vencido ? mesAtual : contrato.prazo.slice(0, 7);
    linhas.push({
      id: contrato.id,
      nome: contrato.nome,
      categoria: categoriaDoContrato(contrato),
      situacao: contrato.situacao,
      ultimoMes,
      parcelas: vencido ? new Map([[mesAtual, saldoCent]]) : distribuir(saldoCent, mesAtual, ultimoMes),
    });
  }
  return linhas;
}

function montarCronograma(linhas: Linha[], hoje: string): CronogramaCasamento {
  const mesAtual = hoje.slice(0, 7);
  const todos = linhas.flatMap((l) => [...l.parcelas].filter(([, v]) => v > 0).map(([mes]) => mes));
  const pendente = linhas.reduce((t, l) => t + (l.pendente ?? 0), 0);
  if (todos.length === 0) return { meses: [], picoMensal: null, mediaMensal: 0, totalProjetado: reais(pendente), pendente: reais(pendente) };

  const ultimo = todos.reduce((a, b) => (b > a ? b : a));
  const primeiro = todos.reduce((a, b) => (b < a ? b : a), mesAtual);
  const totalCent = linhas.reduce((t, l) => t + [...l.parcelas.values()].reduce((s, v) => s + v, 0), 0) + pendente;

  const meses: MesProjetado[] = [];
  let acumulado = 0;
  for (let i = 0, n = mesesEntre(primeiro, ultimo); i < n; i++) {
    const mes = somarMeses(primeiro, i);
    const itens = linhas
      .filter((l) => (l.parcelas.get(mes) ?? 0) > 0)
      .map((l) => ({ id: l.id, nome: l.nome, categoria: l.categoria, situacao: l.situacao, valor: l.parcelas.get(mes)! }))
      .sort((a, b) => b.valor - a.valor || a.nome.localeCompare(b.nome, "pt-BR"));
    const totalMes = itens.reduce((t, it) => t + it.valor, 0);
    acumulado += totalMes;
    meses.push({
      mes,
      totalMes: reais(totalMes),
      saldoDevedorFimMes: reais(totalCent - acumulado),
      acumuladoProjetado: reais(acumulado),
      itens: itens.map((it) => ({ ...it, valor: reais(it.valor) })),
    });
  }

  const pico = meses.reduce<MesProjetado | null>((m, x) => (!m || x.totalMes > m.totalMes ? x : m), null);
  return {
    meses,
    picoMensal: pico ? { mes: pico.mes, valor: pico.totalMes } : null,
    mediaMensal: reais(Math.round(totalCent / meses.length)),
    totalProjetado: reais(totalCent),
    pendente: reais(pendente),
  };
}

/**
 * Quanto sai por mês, de hoje até o fim dos prazos: contratos em aberto (e os planejados,
 * se `incluirPlanejados`), com o saldo de cada um dividido pelos meses até o prazo.
 * Prazo vencido com saldo: tudo no mês atual.
 */
export function projetarCronogramaCasamento(
  resumos: ResumoContrato[],
  hoje: string,
  opcoes: { incluirPlanejados?: boolean } = {},
): CronogramaCasamento {
  return montarCronograma(linhasDosContratos(resumos, hoje, opcoes.incluirPlanejados ?? false), hoje);
}

// ---------- simulação ("E se…") ----------

export interface AmortizacaoSimulada {
  contratoId: string;
  /** AAAA-MM ou AAAA-MM-DD */
  mes: string;
  valorExtra: number;
  /** "total": o valor é o pagamento do mês. "extra" (sem informar): soma à parcela. */
  modo?: "total" | "extra";
}

export interface NovoContratoSimulado {
  nome: string;
  valorTotal: number;
  /** Paga no mês de início; as parcelas começam no mês seguinte. */
  entrada?: number;
  /** AAAA-MM ou AAAA-MM-DD */
  mesInicio: string;
  /** AAAA-MM ou AAAA-MM-DD */
  prazo: string;
  categoria?: string;
}

export interface CenarioSimulacaoCasamento {
  incluirPlanejados?: boolean;
  amortizacoes?: AmortizacaoSimulada[];
  novosContratos?: NovoContratoSimulado[];
}

export interface ComparativoMes {
  mes: string;
  atual: number;
  simulado: number;
  /** Simulado − atual (negativo = sai menos no mês). */
  diferenca: number;
  saldoDevedorAtual: number;
  saldoDevedorSimulado: number;
}

export interface AmortizacaoAplicada {
  contratoId: string;
  nome: string;
  mes: string;
  /** Quanto o mês mudou em relação à parcela (nunca passa do saldo; negativo = pagou menos). */
  valorExtraAplicado: number;
  /** Parcela do mês seguinte, antes e depois de abater (0 = quitou). */
  parcelaAntes: number;
  parcelaDepois: number;
  /** Meses que sobram depois do mês do extra. */
  mesesSeguintes: number;
  /** Sem pagar no fim do prazo, depois deste lançamento. */
  pendente: number;
}

export interface ResultadoSimulacaoCasamento {
  /** Só os contratos fechados, como estão hoje. */
  cronogramaAtual: CronogramaCasamento;
  cronogramaSimulado: CronogramaCasamento;
  comparativoMeses: ComparativoMes[];
  /** Média atual − média simulada (positivo = a média mensal cai). */
  economiaMediaMensal: number;
  /** Pico atual − pico simulado (positivo = o mês mais pesado fica mais leve). */
  reducaoPicoMensal: number;
  /** Contratado + planejados (se incluídos) + novos contratos simulados. */
  novoTotalComprometido: number;
  amortizacoesAplicadas: AmortizacaoAplicada[];
}

function aplicarAmortizacao(linha: Linha, a: AmortizacaoSimulada, mesAtual: string): AmortizacaoAplicada {
  // Aceita AAAA-MM ou uma data AAAA-MM-DD (o mês é o que conta).
  const mesAlvo = a.mes.slice(0, 7);
  const mes = mesAlvo < mesAtual ? mesAtual : mesAlvo;
  const seguinte = somarMeses(mes, 1);
  const parcelaAntes = linha.parcelas.get(seguinte) ?? 0;
  const restante = [...linha.parcelas].filter(([m]) => m >= mes).reduce((t, [, v]) => t + v, linha.pendente ?? 0);
  const doMes = linha.parcelas.get(mes) ?? 0;
  const pagoNoMes = Math.min((a.modo === "total" ? 0 : doMes) + Math.max(0, centavos(a.valorExtra)), restante);
  // Depois do prazo não há o que mudar.
  const extra = mes > linha.ultimoMes ? 0 : pagoNoMes - doMes;

  if (extra !== 0) {
    for (const m of [...linha.parcelas.keys()]) if (m >= mes) linha.parcelas.delete(m);
    linha.parcelas.set(mes, pagoNoMes);
    const novoSaldo = restante - pagoNoMes;
    if (mes < linha.ultimoMes) for (const [m, v] of distribuir(novoSaldo, seguinte, linha.ultimoMes)) linha.parcelas.set(m, v);
    else linha.pendente = novoSaldo;
  }

  return {
    contratoId: linha.id,
    nome: linha.nome,
    mes,
    valorExtraAplicado: reais(extra),
    parcelaAntes: reais(parcelaAntes),
    parcelaDepois: reais(linha.parcelas.get(seguinte) ?? 0),
    mesesSeguintes: mesesEntre(seguinte, linha.ultimoMes),
    pendente: reais(linha.pendente ?? 0),
  };
}

function linhaDoNovo(n: NovoContratoSimulado, indice: number, mesAtual: string): Linha | null {
  const totalCent = centavos(n.valorTotal);
  if (!(totalCent > 0) || !n.mesInicio) return null;
  const inicio = n.mesInicio.slice(0, 7) < mesAtual ? mesAtual : n.mesInicio.slice(0, 7);
  const prazo = (n.prazo || n.mesInicio).slice(0, 7);
  const ultimoMes = prazo > inicio ? prazo : inicio;
  const entradaCent = Math.min(totalCent, Math.max(0, centavos(n.entrada ?? 0)));
  let parcelas: Map<string, number>;
  if (entradaCent > 0 && ultimoMes > inicio) {
    parcelas = distribuir(totalCent - entradaCent, somarMeses(inicio, 1), ultimoMes);
    parcelas.set(inicio, entradaCent + (parcelas.get(inicio) ?? 0));
  } else {
    parcelas = distribuir(totalCent, inicio, ultimoMes);
  }
  return {
    id: `novo-${indice}`,
    nome: n.nome.trim() || "Novo fornecedor",
    categoria: n.categoria?.trim() || CATEGORIA_GERAL,
    situacao: "em_aberto",
    ultimoMes,
    parcelas,
  };
}

/** Combina, em memória (nada é gravado), planejados, pagamentos extras e cotações novas. */
export function simularFinanceiroCasamento(
  resumos: ResumoContrato[],
  hoje: string,
  cenario: CenarioSimulacaoCasamento,
): ResultadoSimulacaoCasamento {
  const mesAtual = hoje.slice(0, 7);
  const incluirPlanejados = cenario.incluirPlanejados ?? false;
  const cronogramaAtual = montarCronograma(linhasDosContratos(resumos, hoje, false), hoje);

  const linhas = linhasDosContratos(resumos, hoje, incluirPlanejados);
  const amortizacoesAplicadas: AmortizacaoAplicada[] = [];
  const amortizacoes = [...(cenario.amortizacoes ?? [])].sort((a, b) => a.mes.slice(0, 7).localeCompare(b.mes.slice(0, 7)));
  for (const a of amortizacoes) {
    const linha = linhas.find((l) => l.id === a.contratoId);
    if (linha) amortizacoesAplicadas.push(aplicarAmortizacao(linha, a, mesAtual));
  }
  const novos = (cenario.novosContratos ?? []).map((n, i) => linhaDoNovo(n, i, mesAtual)).filter((l): l is Linha => l !== null);
  const cronogramaSimulado = montarCronograma([...linhas, ...novos], hoje);

  const porMes = (c: CronogramaCasamento) => new Map(c.meses.map((m) => [m.mes, m]));
  const atualPorMes = porMes(cronogramaAtual);
  const simPorMes = porMes(cronogramaSimulado);
  const todosMeses = [...new Set([...atualPorMes.keys(), ...simPorMes.keys()])].sort();
  // Saldo devedor de um mês sem desembolso: o do último mês com valor antes dele (ou o total).
  const saldoEm = (c: CronogramaCasamento, mes: string) => {
    const antes = c.meses.filter((m) => m.mes <= mes).at(-1);
    return antes ? antes.saldoDevedorFimMes : c.totalProjetado;
  };
  const comparativoMeses = todosMeses.map((mes) => {
    const atual = atualPorMes.get(mes)?.totalMes ?? 0;
    const simulado = simPorMes.get(mes)?.totalMes ?? 0;
    return {
      mes,
      atual,
      simulado,
      diferenca: reais(centavos(simulado) - centavos(atual)),
      saldoDevedorAtual: saldoEm(cronogramaAtual, mes),
      saldoDevedorSimulado: saldoEm(cronogramaSimulado, mes),
    };
  });

  const contratado = resumos.filter(fechado).reduce((t, r) => t + centavos(r.contrato.valorTotal), 0);
  const planejados = incluirPlanejados
    ? resumos.filter((r) => !fechado(r)).reduce((t, r) => t + centavos(orcadoEfetivo(r.contrato)), 0)
    : 0;
  const novosCent = (cenario.novosContratos ?? []).reduce((t, n) => t + Math.max(0, centavos(n.valorTotal)), 0);

  return {
    cronogramaAtual,
    cronogramaSimulado,
    comparativoMeses,
    economiaMediaMensal: reais(centavos(cronogramaAtual.mediaMensal) - centavos(cronogramaSimulado.mediaMensal)),
    reducaoPicoMensal: reais(centavos(cronogramaAtual.picoMensal?.valor ?? 0) - centavos(cronogramaSimulado.picoMensal?.valor ?? 0)),
    novoTotalComprometido: reais(contratado + planejados + novosCent),
    amortizacoesAplicadas,
  };
}
