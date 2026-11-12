/**
 * Ciclo de investimento: de hoje até a véspera da próxima entrada de dinheiro (ex.: o salário).
 * Acha o dia em que a conta fica mais baixa no ciclo e, descontando a reserva mínima,
 * recomenda quanto dá para tirar da conta e guardar (caixinha, CDB…).
 *
 * Função pura, sem planilha: roda no servidor (Investimentos) e no navegador (Simulação).
 * Recebe a projeção diária que já existe (`calcularDias`), então aportes já feitos, contas
 * fixas, pendentes e diário já estão nos saldos.
 */
import { dataDoFixo, somarDias, somarMeses, type ContaFixaCalculo, type Dia, type LancamentoCalculo, type MovimentoCalculo } from "./casal-calculo";

const centavos = (v: number) => Math.round(v * 100);
const reais = (c: number) => c / 100;

export interface EntradaDoCiclo {
  data: string;
  descricao: string;
  valor: number;
  fixoId: string;
}

export interface SaldoDoDia {
  data: string;
  saldo: number;
}

export interface ResultadoCiclo {
  /**
   * ok = dá para analisar; sem-entrada = nenhuma entrada fixa futura cadastrada;
   * sem-projecao = a projeção não cobre o ciclo (ex.: saldo inicial ainda não informado).
   */
  situacao: "ok" | "sem-entrada" | "sem-projecao";
  hoje: string;
  /** Entrada que fecha o ciclo (null em "sem-entrada"). */
  proximaEntrada: EntradaDoCiclo | null;
  /** O marco escolhido não existe mais (ou não é entrada): usou qualquer entrada fixa. */
  marcoIgnorado: boolean;
  /** Último dia do ciclo (véspera da próxima entrada). */
  fim: string;
  /** Saldo projetado de cada dia do ciclo, de hoje até `fim`. */
  dias: SaldoDoDia[];
  menorSaldo: SaldoDoDia | null;
  reserva: number;
  /** Menor saldo − reserva (pode ser negativa). */
  folga: number;
  /** Quanto investir hoje sem o menor saldo ficar abaixo da reserva (reais inteiros, nunca negativo). */
  sugestao: number;
  saldoFimCiclo: number;
  saldoFimCicloInvestindo: number;
  /** Primeiro dia do ciclo com saldo negativo, já sem investir nada (ou null). */
  primeiroNegativo: string | null;
  /** Aportes − resgates desde a entrada anterior até hoje (já descontados da projeção). */
  guardadoNoCiclo: number;
}

const confirmadosPorMes = (lancamentos: Pick<LancamentoCalculo, "fixoId" | "data">[]) =>
  new Set(lancamentos.filter((l) => l.fixoId).map((l) => `${l.fixoId}|${l.data.slice(0, 7)}`));

const ativo = (f: ContaFixaCalculo, mes: string) => f.inicio <= mes && (!f.fim || mes <= f.fim);

/** Datas em que as entradas fixas caem, do mês `de` ao mês `ate` (mesma regra da projeção). */
function datasDasEntradas(
  fixos: ContaFixaCalculo[],
  lancamentos: Pick<LancamentoCalculo, "fixoId" | "data">[],
  de: string,
  ate: string,
  incluirConfirmadas: boolean,
): EntradaDoCiclo[] {
  const confirmadas = confirmadosPorMes(lancamentos);
  const saida: EntradaDoCiclo[] = [];
  for (let mes = de; mes <= ate; mes = somarMeses(mes, 1)) {
    for (const f of fixos) {
      if (f.tipo !== "entrada" || !ativo(f, mes)) continue;
      const confirmada = confirmadas.has(`${f.id}|${mes}`);
      if (confirmada && !incluirConfirmadas) continue;
      saida.push({ data: dataDoFixo(f, mes), descricao: f.descricao, valor: f.valor, fixoId: f.id });
    }
  }
  return saida.sort((a, b) => a.data.localeCompare(b.data));
}

/** Fixos que marcam o ciclo: o escolhido, ou todas as entradas fixas se não houver (ou se sumiu). */
function fixosDoMarco(fixos: ContaFixaCalculo[], marcoId: string) {
  const marco = marcoId ? fixos.find((f) => f.id === marcoId && f.tipo === "entrada") : undefined;
  return { lista: marco ? [marco] : fixos.filter((f) => f.tipo === "entrada"), ignorado: Boolean(marcoId) && !marco };
}

/** Próxima entrada que fecha o ciclo: a primeira depois de hoje ainda não recebida (até 13 meses à frente). */
export function proximaEntrada(
  fixos: ContaFixaCalculo[],
  lancamentos: Pick<LancamentoCalculo, "fixoId" | "data">[],
  hoje: string,
  marcoId = "",
): EntradaDoCiclo | null {
  const { lista } = fixosDoMarco(fixos, marcoId);
  const mes = hoje.slice(0, 7);
  return datasDasEntradas(lista, lancamentos, mes, somarMeses(mes, 13), false).find((e) => e.data > hoje) ?? null;
}

/** O que o cálculo do ciclo precisa (pequeno o bastante para ir do servidor para o navegador). */
export interface DadosCiclo {
  /** Saldo projetado dia a dia (de `calcularDias`). */
  dias: Pick<Dia, "data" | "saldo">[];
  fixos: ContaFixaCalculo[];
  lancamentos: Pick<LancamentoCalculo, "fixoId" | "data">[];
  movimentos: MovimentoCalculo[];
  reserva: number;
  marcoId?: string;
}

/**
 * Analisa o ciclo que começa em `hoje`. Para "e se eu guardar no dia X", passe X como `hoje`:
 * o ciclo vai de X até a véspera da próxima entrada depois de X (os dias antes de X não mudam).
 */
export function analisarCiclo(e: DadosCiclo & { hoje: string }): ResultadoCiclo {
  const reserva = Math.max(0, Number.isFinite(e.reserva) ? e.reserva : 0);
  const { lista, ignorado } = fixosDoMarco(e.fixos, e.marcoId ?? "");
  const proxima = proximaEntrada(e.fixos, e.lancamentos, e.hoje, e.marcoId ?? "");
  const vazio: ResultadoCiclo = {
    situacao: "sem-entrada",
    hoje: e.hoje,
    proximaEntrada: proxima,
    marcoIgnorado: ignorado,
    fim: e.hoje,
    dias: [],
    menorSaldo: null,
    reserva,
    folga: 0,
    sugestao: 0,
    saldoFimCiclo: 0,
    saldoFimCicloInvestindo: 0,
    primeiroNegativo: null,
    guardadoNoCiclo: 0,
  };
  if (!proxima) return vazio;

  const fim = somarDias(proxima.data, -1);
  const dias = e.dias.filter((d) => d.data >= e.hoje && d.data <= fim).map((d) => ({ data: d.data, saldo: d.saldo }));
  // A projeção precisa cobrir o ciclo inteiro: sem o último dia, o ponto mais baixo pode estar faltando.
  if (dias.length === 0 || dias[dias.length - 1].data !== fim) return { ...vazio, situacao: "sem-projecao", fim };

  const menor = dias.reduce((m, d) => (d.saldo < m.saldo ? d : m));
  const folgaC = centavos(menor.saldo) - centavos(reserva);
  const sugestaoC = folgaC > 0 ? Math.floor(folgaC / 100) * 100 : 0;
  const ultimo = centavos(dias[dias.length - 1].saldo);

  // Entrada anterior (recebida ou não) = começo do ciclo, para somar o que já foi guardado nele.
  const mes = e.hoje.slice(0, 7);
  const anterior = datasDasEntradas(lista, e.lancamentos, somarMeses(mes, -2), mes, true)
    .filter((x) => x.data <= e.hoje)
    .at(-1)?.data;
  const guardadoC = e.movimentos
    .filter((m) => m.tipo !== "saldo" && m.data <= e.hoje && (!anterior || m.data >= anterior))
    .reduce((t, m) => t + (m.tipo === "aporte" ? 1 : -1) * centavos(m.valor), 0);

  return {
    situacao: "ok",
    hoje: e.hoje,
    proximaEntrada: proxima,
    marcoIgnorado: ignorado,
    fim,
    dias,
    menorSaldo: menor,
    reserva,
    folga: reais(folgaC),
    sugestao: reais(sugestaoC),
    saldoFimCiclo: reais(ultimo),
    saldoFimCicloInvestindo: reais(ultimo - sugestaoC),
    primeiroNegativo: dias.find((d) => d.saldo < 0)?.data ?? null,
    guardadoNoCiclo: anterior ? reais(guardadoC) : 0,
  };
}

export interface AvaliacaoAporte {
  /** O aporte cai dentro do ciclo analisado. */
  noCiclo: boolean;
  /** Menor saldo do ciclo depois do aporte. */
  menorDepois: SaldoDoDia | null;
  /** Primeiro dia do ciclo que fica negativo por causa do aporte (ou já era negativo). */
  primeiroNegativo: string | null;
  abaixoDaReserva: boolean;
}

/** E se investir `valor` em `data`? Os dias a partir da data perdem esse valor. */
export function avaliarAporte(ciclo: ResultadoCiclo, valor: number, data = ciclo.hoje): AvaliacaoAporte {
  const v = centavos(Math.max(0, Number.isFinite(valor) ? valor : 0));
  const noCiclo = ciclo.situacao === "ok" && data <= ciclo.fim;
  if (!noCiclo || v === 0) {
    return { noCiclo, menorDepois: ciclo.menorSaldo, primeiroNegativo: ciclo.primeiroNegativo, abaixoDaReserva: false };
  }
  const depois = ciclo.dias.map((d) => ({ data: d.data, saldo: d.data >= data ? reais(centavos(d.saldo) - v) : d.saldo }));
  const menor = depois.reduce((m, d) => (d.saldo < m.saldo ? d : m));
  return {
    noCiclo,
    menorDepois: menor,
    primeiroNegativo: depois.find((d) => d.saldo < 0)?.data ?? null,
    abaixoDaReserva: centavos(menor.saldo) < centavos(ciclo.reserva),
  };
}

export interface DicaDeQuandoGuardar {
  /** Dia em que dá para guardar mais (o mais cedo, em caso de empate). */
  melhor: { data: string; sugestao: number; ciclo: ResultadoCiclo };
  /** Quanto dá para guardar hoje, para comparar. */
  hoje: number;
  /** O melhor dia é o de uma entrada (ex.: o salário caindo). */
  ehDiaDeEntrada: boolean;
}

/**
 * Dica de quando começar a guardar neste ciclo: testa cada dia de hoje até o dia da próxima entrada
 * (inclusive) e acha o dia em que dá para guardar mais sem furar a reserva. Não olha além disso:
 * esperar mais sempre "acumula" e pareceria melhor. Null se nenhum dia tem folga (ou sem projeção).
 */
export function melhorDiaParaGuardar(dados: DadosCiclo, hoje: string): DicaDeQuandoGuardar | null {
  const ultimoProjetado = dados.dias.at(-1)?.data ?? hoje;
  const limite = proximaEntrada(dados.fixos, dados.lancamentos, hoje, dados.marcoId ?? "")?.data;
  if (!limite) return null;
  let melhor: DicaDeQuandoGuardar["melhor"] | null = null;
  let deHoje = 0;
  for (let d = hoje; d <= limite && d <= ultimoProjetado; d = somarDias(d, 1)) {
    const ciclo = analisarCiclo({ ...dados, hoje: d });
    if (ciclo.situacao !== "ok") continue;
    if (d === hoje) deHoje = ciclo.sugestao;
    if (!melhor || ciclo.sugestao > melhor.sugestao) melhor = { data: d, sugestao: ciclo.sugestao, ciclo };
  }
  if (!melhor || melhor.sugestao <= 0) return null;
  const data = melhor.data;
  const ehDiaDeEntrada = dados.fixos.some(
    (f) => f.tipo === "entrada" && dataDoFixo(f, data.slice(0, 7)) === data && f.inicio <= data.slice(0, 7) && (!f.fim || data.slice(0, 7) <= f.fim),
  );
  return { melhor, hoje: deHoje, ehDiaDeEntrada };
}
