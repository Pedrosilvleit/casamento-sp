/**
 * Cálculo dos Lançamentos Casal (regras puras, sem planilha), inspirado na
 * "Planilha Financeira - Pedro Gabriel":
 *
 *   saldo do dia = saldo de ontem + entradas − (saídas + diário)
 *
 * - Dias que já passaram: tudo real. O diário é o que foi gasto de verdade nas categorias
 *   "do diário" (sem lançamento = zero).
 * - Mês atual, de hoje em diante: o que sobra do orçamento do diário é dividido pelos dias que faltam.
 * - Meses futuros: diário planejado + contas fixas + lançamentos já agendados.
 *
 * Todos os valores internos são em centavos (inteiros).
 */

export type TipoMovimento = "entrada" | "saida";

export interface CategoriaCalculo {
  id: string;
  tipo: TipoMovimento;
  /** Gasto do dia a dia: entra no orçamento do diário. */
  diario: boolean;
  /** Média de gasto por mês (R$). Só conta nas categorias do diário. */
  mediaMensal: number;
}

export interface LancamentoCalculo {
  id: string;
  data: string;
  tipo: TipoMovimento;
  valor: number;
  categoriaId: string;
  descricao: string;
  /** Conta fixa que este lançamento confirma (vazio = lançamento avulso). */
  fixoId: string;
}

export interface ContaFixaCalculo {
  id: string;
  descricao: string;
  tipo: TipoMovimento;
  valor: number;
  /** Dia do mês (1 a 31; em meses mais curtos, cai no último dia). */
  dia: number;
  /** Primeiro mês (AAAA-MM). */
  inicio: string;
  /** Último mês (AAAA-MM) ou vazio = sem fim. */
  fim: string;
}

export interface MovimentoCalculo {
  data: string;
  tipo: "aporte" | "resgate" | "saldo";
  valor: number;
}

/** Item de fora (ex.: um plano da simulação), tratado como lançamento previsto. */
export interface ItemPrevisto {
  data: string;
  tipo: TipoMovimento;
  valor: number;
  descricao: string;
}

export interface DadosCalculo {
  saldoInicial: number;
  /** Data (ISO) a partir da qual o saldo inicial vale (início do dia). */
  dataInicial: string;
  categorias: CategoriaCalculo[];
  lancamentos: LancamentoCalculo[];
  fixos: ContaFixaCalculo[];
  movimentos: MovimentoCalculo[];
  hoje: string;
  /** Último dia a calcular (ISO). */
  ate: string;
  /** Troca o diário planejado por um valor fixo por dia (simulação "e se o diário fosse X"). */
  diarioPorDia?: number;
  previstos?: ItemPrevisto[];
}

export type Faixa = "muito-negativo" | "negativo" | "atencao" | "bom" | "otimo";

export interface ItemDoDia {
  descricao: string;
  tipo: TipoMovimento;
  valor: number;
  /** true = projeção (conta fixa futura ou plano), false = lançado. */
  previsto: boolean;
  lancamentoId?: string;
}

export interface Dia {
  data: string;
  entradas: number;
  saidas: number;
  diario: number;
  /** "real" = gasto lançado; "planejado" = diário previsto. */
  tipoDiario: "real" | "planejado";
  saldo: number;
  faixa: Faixa;
  itens: ItemDoDia[];
}

export interface Pendente {
  fixoId: string;
  descricao: string;
  tipo: TipoMovimento;
  valor: number;
  data: string;
}

export interface SituacaoDiario {
  /** Diário planejado do mês (R$/dia). */
  porDia: number;
  /** Orçamento do diário no mês (desde o início, se começou no meio do mês). */
  orcamento: number;
  /** Já gasto no diário neste mês, até ontem. */
  gastoAteOntem: number;
  /** Gasto hoje nas categorias do diário. */
  gastoHoje: number;
  /** Quanto dá para gastar por dia, de hoje até o fim do mês. */
  disponivelPorDia: number;
  /** Quanto ainda dá para gastar hoje. */
  restaHoje: number;
  diasRestantes: number;
}

export interface ResultadoCalculo {
  dias: Dia[];
  pendentes: Pendente[];
  diario: SituacaoDiario;
}

// ---------- datas ----------

const centavos = (v: number) => Math.round(v * 100);
const reais = (c: number) => c / 100;

export function diasNoMes(mes: string): number {
  const [ano, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(ano, m, 0)).getUTCDate();
}

export function somarDias(data: string, n: number): string {
  const d = new Date(`${data}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function somarMeses(mes: string, n: number): string {
  const [ano, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(ano, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** Data em que uma conta fixa cai num mês (dia 31 em mês de 30 dias → dia 30). */
export function dataDoFixo(fixo: Pick<ContaFixaCalculo, "dia">, mes: string): string {
  const dia = Math.min(Math.max(1, Math.trunc(fixo.dia)), diasNoMes(mes));
  return `${mes}-${String(dia).padStart(2, "0")}`;
}

function fixoAtivoNoMes(f: ContaFixaCalculo, mes: string): boolean {
  return f.inicio <= mes && (!f.fim || mes <= f.fim);
}

// ---------- cores e diário ----------

/** Faixas de cor do saldo, as mesmas da planilha do Pedro. */
export function faixaDoSaldo(valor: number): Faixa {
  if (valor < -500) return "muito-negativo";
  if (valor < 0) return "negativo";
  if (valor <= 1000) return "atencao";
  if (valor <= 2000) return "bom";
  return "otimo";
}

export const ROTULO_FAIXA: Record<Faixa, string> = {
  "muito-negativo": "Muito negativo (abaixo de −R$ 500)",
  negativo: "Negativo (até −R$ 500)",
  atencao: "Atenção (até R$ 1.000)",
  bom: "Bom (R$ 1.000 a R$ 2.000)",
  otimo: "Ótimo (acima de R$ 2.000)",
};

/** Arredonda para cima, de R$ 5 em R$ 5. */
export function arredondarDiario(valor: number): number {
  return valor <= 0 ? 0 : Math.ceil(valor / 5 - 1e-9) * 5;
}

/** Soma das médias mensais das categorias do diário. */
export function somaMensalDoDiario(categorias: CategoriaCalculo[]): number {
  return reais(
    categorias.filter((c) => c.diario && c.tipo === "saida").reduce((t, c) => t + centavos(c.mediaMensal), 0),
  );
}

/** Diário do mês: soma mensal ÷ dias do mês, arredondado para cima de R$ 5 em R$ 5. */
export function diarioDoMes(somaMensal: number, mes: string): number {
  return arredondarDiario(somaMensal / diasNoMes(mes));
}

// ---------- cálculo ----------

export function calcularDias(d: DadosCalculo): ResultadoCalculo {
  const diarioCat = new Set(d.categorias.filter((c) => c.diario).map((c) => c.id));
  const somaMensal = somaMensalDoDiario(d.categorias);
  const diarioMes = (mes: string) => (d.diarioPorDia !== undefined ? Math.max(0, d.diarioPorDia) : diarioDoMes(somaMensal, mes));
  const mesHoje = d.hoje.slice(0, 7);

  // Fluxos por data (centavos).
  const porData = new Map<string, { entradas: number; contas: number; diario: number; itens: ItemDoDia[] }>();
  const doDia = (data: string) => {
    let x = porData.get(data);
    if (!x) porData.set(data, (x = { entradas: 0, contas: 0, diario: 0, itens: [] }));
    return x;
  };

  for (const l of d.lancamentos) {
    if (l.data < d.dataInicial) continue;
    const x = doDia(l.data);
    const v = centavos(l.valor);
    if (l.tipo === "entrada") x.entradas += v;
    else if (diarioCat.has(l.categoriaId)) x.diario += v;
    else x.contas += v;
    x.itens.push({ descricao: l.descricao, tipo: l.tipo, valor: l.valor, previsto: false, lancamentoId: l.id });
  }

  for (const m of d.movimentos) {
    if (m.data < d.dataInicial || m.tipo === "saldo") continue;
    const x = doDia(m.data);
    const v = centavos(m.valor);
    if (m.tipo === "aporte") x.contas += v;
    else x.entradas += v;
    x.itens.push({
      descricao: m.tipo === "aporte" ? "Aporte em investimento" : "Resgate de investimento",
      tipo: m.tipo === "aporte" ? "saida" : "entrada",
      valor: m.valor,
      previsto: false,
    });
  }

  for (const p of d.previstos ?? []) {
    // Plano de hoje em diante (um item para hoje também conta: ex.: "guardar hoje").
    if (p.data < d.hoje || p.data < d.dataInicial) continue;
    const x = doDia(p.data);
    const v = centavos(p.valor);
    if (p.tipo === "entrada") x.entradas += v;
    else x.contas += v;
    x.itens.push({ descricao: p.descricao, tipo: p.tipo, valor: p.valor, previsto: true });
  }

  // Contas fixas: projetadas nos dias futuros; as de dias passados sem lançamento ficam pendentes.
  const confirmadas = new Set(
    d.lancamentos.filter((l) => l.fixoId).map((l) => `${l.fixoId}|${l.data.slice(0, 7)}`),
  );
  const pendentes: Pendente[] = [];
  for (let mes = d.dataInicial.slice(0, 7); mes <= d.ate.slice(0, 7); mes = somarMeses(mes, 1)) {
    for (const f of d.fixos) {
      if (!fixoAtivoNoMes(f, mes) || confirmadas.has(`${f.id}|${mes}`)) continue;
      const data = dataDoFixo(f, mes);
      if (data < d.dataInicial || data > d.ate) continue;
      if (data <= d.hoje) {
        pendentes.push({ fixoId: f.id, descricao: f.descricao, tipo: f.tipo, valor: f.valor, data });
        // Ainda não confirmada: entra na projeção como esperada, no dia de hoje.
        if (d.hoje <= d.ate) {
          const x = doDia(d.hoje);
          const v = centavos(f.valor);
          if (f.tipo === "entrada") x.entradas += v;
          else x.contas += v;
          x.itens.push({ descricao: `${f.descricao} (pendente)`, tipo: f.tipo, valor: f.valor, previsto: true });
        }
        continue;
      }
      const x = doDia(data);
      const v = centavos(f.valor);
      if (f.tipo === "entrada") x.entradas += v;
      else x.contas += v;
      x.itens.push({ descricao: f.descricao, tipo: f.tipo, valor: f.valor, previsto: true });
    }
  }

  // Diário do mês atual: o que sobra do orçamento é dividido pelos dias que faltam.
  const inicioMesAtual = d.dataInicial > `${mesHoje}-01` ? d.dataInicial : `${mesHoje}-01`;
  const fimMesAtual = `${mesHoje}-${String(diasNoMes(mesHoje)).padStart(2, "0")}`;
  const diarioHojeMes = centavos(diarioMes(mesHoje));
  const diasContados = Math.max(0, diasEntre(inicioMesAtual, fimMesAtual) + 1);
  const orcamento = diarioHojeMes * diasContados;
  let gastoAteOntem = 0;
  for (let data = inicioMesAtual; data < d.hoje; data = somarDias(data, 1)) gastoAteOntem += porData.get(data)?.diario ?? 0;
  const gastoHoje = d.hoje >= d.dataInicial ? (porData.get(d.hoje)?.diario ?? 0) : 0;
  const inicioRestante = d.hoje > inicioMesAtual ? d.hoje : inicioMesAtual;
  const diasRestantes = Math.max(0, diasEntre(inicioRestante, fimMesAtual) + 1);
  const disponivelPorDia = diasRestantes > 0 ? Math.max(0, Math.floor((orcamento - gastoAteOntem) / diasRestantes)) : 0;
  const diarioHoje = Math.max(gastoHoje, disponivelPorDia);
  // Se o controle só começa depois de hoje, todos os dias do mês são "futuros" e dividem igual.
  const hojeNoControle = d.hoje >= inicioMesAtual;
  const depoisDeHoje = !hojeNoControle
    ? disponivelPorDia
    : diasRestantes > 1
      ? Math.max(0, Math.floor((orcamento - gastoAteOntem - diarioHoje) / (diasRestantes - 1)))
      : 0;

  const dias: Dia[] = [];
  let saldo = centavos(d.saldoInicial);
  for (let data = d.dataInicial; data <= d.ate; data = somarDias(data, 1)) {
    const x = porData.get(data);
    const mes = data.slice(0, 7);
    let diario: number;
    let tipoDiario: Dia["tipoDiario"];
    if (data < d.hoje) {
      diario = x?.diario ?? 0;
      tipoDiario = "real";
    } else if (data === d.hoje) {
      diario = diarioHoje;
      tipoDiario = gastoHoje >= disponivelPorDia ? "real" : "planejado";
    } else if (mes === mesHoje) {
      diario = depoisDeHoje + (x?.diario ?? 0); // gasto já agendado para um dia futuro também conta
      tipoDiario = "planejado";
    } else {
      diario = centavos(diarioMes(mes)) + (x?.diario ?? 0);
      tipoDiario = "planejado";
    }
    const entradas = x?.entradas ?? 0;
    const saidas = x?.contas ?? 0;
    saldo += entradas - saidas - diario;
    dias.push({
      data,
      entradas: reais(entradas),
      saidas: reais(saidas),
      diario: reais(diario),
      tipoDiario,
      saldo: reais(saldo),
      faixa: faixaDoSaldo(reais(saldo)),
      itens: x?.itens ?? [],
    });
  }

  return {
    dias,
    pendentes: pendentes.sort((a, b) => a.data.localeCompare(b.data)),
    diario: {
      porDia: reais(diarioHojeMes),
      orcamento: reais(orcamento),
      gastoAteOntem: reais(gastoAteOntem),
      gastoHoje: reais(gastoHoje),
      disponivelPorDia: reais(disponivelPorDia),
      restaHoje: reais(Math.max(0, disponivelPorDia - gastoHoje)),
      diasRestantes,
    },
  };
}

function diasEntre(de: string, ate: string): number {
  return Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000);
}

// ---------- resumo do mês ----------

export interface ResumoMesCasal {
  mes: string;
  entradas: number;
  saidas: number;
  diario: number;
  /** Saídas + diário. */
  saidaTotal: number;
  /** Entradas − saída total. */
  performance: number;
  saldoFinal: number;
  faixa: Faixa;
  /** Aportes − resgates do mês (quanto foi guardado). */
  guardado: number;
  /** Entradas do mês sem os resgates de investimento. */
  renda: number;
  /** Guardado ÷ renda do mês (entradas sem os resgates), de 0 a 1; null se não houve renda. */
  percentualGuardado: number | null;
}

export function resumirMeses(dias: Dia[], movimentos: MovimentoCalculo[] = []): ResumoMesCasal[] {
  const meses = new Map<string, Dia[]>();
  for (const dia of dias) meses.set(dia.data.slice(0, 7), [...(meses.get(dia.data.slice(0, 7)) ?? []), dia]);
  return [...meses.entries()].map(([mes, doMes]) => {
    const soma = (f: (x: Dia) => number) => doMes.reduce((t, x) => t + centavos(f(x)), 0);
    const entradas = soma((x) => x.entradas);
    const saidas = soma((x) => x.saidas);
    const diario = soma((x) => x.diario);
    const doMesInv = movimentos.filter((m) => m.data.startsWith(mes) && m.tipo !== "saldo");
    const guardado = doMesInv.reduce((t, m) => t + (m.tipo === "aporte" ? 1 : -1) * centavos(m.valor), 0);
    // A % guardada é sobre a renda do mês: resgate é dinheiro de vocês voltando, não renda.
    const resgates = doMesInv.filter((m) => m.tipo === "resgate").reduce((t, m) => t + centavos(m.valor), 0);
    const renda = entradas - resgates;
    const saldoFinal = doMes[doMes.length - 1].saldo;
    return {
      mes,
      entradas: reais(entradas),
      saidas: reais(saidas),
      diario: reais(diario),
      saidaTotal: reais(saidas + diario),
      performance: reais(entradas - saidas - diario),
      saldoFinal,
      faixa: faixaDoSaldo(saldoFinal),
      guardado: reais(guardado),
      renda: reais(renda),
      percentualGuardado: renda > 0 ? guardado / renda : null,
    };
  });
}

// ---------- simulação ----------

export type FormaPlano = "unico" | "parcelado" | "mensal";

export interface ItemPlano {
  descricao: string;
  tipo: TipoMovimento;
  /** Único/mensal: valor de cada vez. Parcelado: valor TOTAL (dividido nas parcelas). */
  valor: number;
  /** Data da primeira vez (ISO). */
  inicio: string;
  forma: FormaPlano;
  /** Parcelas (parcelado) ou meses (mensal). Ignorado no único. */
  vezes: number;
}

/** Transforma o plano em itens com data (parcelas e meses caem no mesmo dia, mês a mês). */
export function expandirPlano(itens: ItemPlano[]): ItemPrevisto[] {
  const saida: ItemPrevisto[] = [];
  for (const item of itens) {
    const total = centavos(item.valor);
    if (total <= 0) continue;
    const vezes = item.forma === "unico" ? 1 : Math.max(1, Math.trunc(item.vezes));
    const dia = Number(item.inicio.slice(8, 10));
    for (let i = 0; i < vezes; i++) {
      const mes = somarMeses(item.inicio.slice(0, 7), i);
      let valor = total;
      if (item.forma === "parcelado") {
        const base = Math.floor(total / vezes);
        valor = i === vezes - 1 ? total - base * (vezes - 1) : base; // última parcela leva os centavos
      }
      const sufixo = vezes > 1 ? ` (${i + 1}/${vezes})` : "";
      saida.push({ data: dataDoFixo({ dia }, mes), tipo: item.tipo, valor: reais(valor), descricao: `${item.descricao}${sufixo}` });
    }
  }
  return saida;
}

export interface ResultadoSimulacao {
  base: ResumoMesCasal[];
  comPlano: ResumoMesCasal[];
  /** Ponto mais baixo do saldo com o plano (a partir de hoje). */
  menorSaldo: { valor: number; data: string };
  menorSaldoBase: { valor: number; data: string };
  /** Primeiro dia em que o saldo fica negativo com o plano (ou null). */
  primeiroNegativo: string | null;
  /** Diferença no saldo do último mês: com plano − sem plano. */
  diferencaFinal: number;
  /** Viabilidade pela cor do ponto mais baixo. */
  faixa: Faixa;
  /** Saldo dia a dia com o plano (para o ciclo de investimento da simulação). */
  diasComPlano: Dia[];
}

/**
 * Simula um plano sobre a situação atual: compara o saldo de cada mês sem e com o plano.
 * `diarioPorDia` opcional troca o diário planejado (R$/dia) só na versão com o plano.
 */
export function simular(
  dados: Omit<DadosCalculo, "previstos" | "diarioPorDia">,
  plano: ItemPlano[],
  opcoes: { diarioPorDia?: number } = {},
): ResultadoSimulacao {
  const base = calcularDias(dados);
  const com = calcularDias({ ...dados, previstos: expandirPlano(plano), diarioPorDia: opcoes.diarioPorDia });
  const menor = (dias: Dia[]) =>
    dias
      .filter((x) => x.data >= dados.hoje)
      .reduce((m, x) => (x.saldo < m.valor ? { valor: x.saldo, data: x.data } : m), {
        valor: Number.POSITIVE_INFINITY,
        data: "",
      });
  const menorCom = menor(com.dias);
  const mesesBase = resumirMeses(base.dias, dados.movimentos).filter((m) => m.mes >= dados.hoje.slice(0, 7));
  const mesesCom = resumirMeses(com.dias, dados.movimentos).filter((m) => m.mes >= dados.hoje.slice(0, 7));
  const ultimo = (r: ResumoMesCasal[]) => (r.length ? r[r.length - 1].saldoFinal : 0);
  return {
    base: mesesBase,
    comPlano: mesesCom,
    menorSaldo: menorCom,
    menorSaldoBase: menor(base.dias),
    primeiroNegativo: com.dias.find((x) => x.data >= dados.hoje && x.saldo < 0)?.data ?? null,
    diferencaFinal: reais(centavos(ultimo(mesesCom)) - centavos(ultimo(mesesBase))),
    faixa: faixaDoSaldo(menorCom.valor),
    diasComPlano: com.dias,
  };
}

// ---------- investimentos ----------

/** Saldo de um investimento: última atualização de saldo + aportes − resgates depois dela. */
export function saldoInvestimento(movimentos: MovimentoCalculo[], ate?: string): number {
  const ordenados = movimentos.filter((m) => !ate || m.data <= ate).sort((a, b) => a.data.localeCompare(b.data));
  let saldo = 0;
  for (const m of ordenados) {
    const v = centavos(m.valor);
    if (m.tipo === "saldo") saldo = v;
    else if (m.tipo === "aporte") saldo += v;
    else saldo -= v;
  }
  return reais(saldo);
}

/** Projeção com rendimento mensal composto (taxa em %): valor daqui a `meses` meses. */
export function projetarRendimento(saldo: number, taxaMensalPct: number, meses: number): number {
  return reais(Math.round(centavos(saldo) * Math.pow(1 + taxaMensalPct / 100, meses)));
}
