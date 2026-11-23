import type { AcessoPlanilha } from "@/lib/planilha/tipos";
import { listarAtividades, type Atividade } from "./atividades";
import {
  calcularDias,
  resumirMeses,
  saldoInvestimento,
  type Faixa,
  type ResumoMesCasal,
  type SituacaoDiario,
} from "./casal-calculo";
import { carregarCasal, paraCalculo } from "./casal";
import { calcularTotais, listarConvidados, type Totais } from "./convidados";
import { listarFamilias } from "./familias";
import { acharBuffet, resumirFinanceiro, type ResumoContrato, type TotaisFinanceiro } from "./financeiro-casamento";
import {
  convidadosPorFamilia,
  gastosPorCategoria,
  respostas,
  somarPorMes,
  type ItemRanking,
  type ValorNoMes,
} from "./painel";
import { lerVisibilidade, type Visibilidade } from "./preferencias";

/** Data do casamento (ISO). */
export const DATA_CASAMENTO = "2027-07-25";
/** Início da cerimônia (horário de São Paulo). */
export const HORA_CASAMENTO = "19:00";
/** O instante do "sim", para a contagem regressiva. */
export const MOMENTO_CASAMENTO = `${DATA_CASAMENTO}T${HORA_CASAMENTO}:00-03:00`;

export interface Contagem {
  meses: number;
  dias: number;
  horas: number;
  minutos: number;
  segundos: number;
  /** O momento já chegou. */
  chegou: boolean;
}

/** São Paulo é sempre UTC−3 (sem horário de verão desde 2019). */
const FUSO_MS = 3 * 60 * 60 * 1000;

/** Soma meses no relógio de São Paulo; dia 31 num mês de 30 dias vira dia 30. */
function somarMesesLocal(local: Date, n: number): Date {
  const d = new Date(local.getTime());
  const dia = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimo));
  return d;
}

/**
 * Quanto falta de `agora` até `alvo`, em meses de calendário + dias, horas, minutos e segundos
 * (como no relógio: de 12/11 15:00 a 25/07 19:00 são 8 meses, 13 dias e 4 horas).
 */
export function contagemRegressiva(agora: number, alvo: string = MOMENTO_CASAMENTO): Contagem {
  const fim = Date.parse(alvo);
  if (agora >= fim) return { meses: 0, dias: 0, horas: 0, minutos: 0, segundos: 0, chegou: true };
  const localAgora = new Date(agora - FUSO_MS);
  const localFim = new Date(fim - FUSO_MS);
  let meses = (localFim.getUTCFullYear() - localAgora.getUTCFullYear()) * 12 + (localFim.getUTCMonth() - localAgora.getUTCMonth());
  let marco = somarMesesLocal(localAgora, meses);
  while (meses > 0 && marco.getTime() > localFim.getTime()) {
    meses--;
    marco = somarMesesLocal(localAgora, meses);
  }
  let resto = Math.floor((localFim.getTime() - marco.getTime()) / 1000);
  const dias = Math.floor(resto / 86_400);
  resto -= dias * 86_400;
  const horas = Math.floor(resto / 3600);
  resto -= horas * 3600;
  const minutos = Math.floor(resto / 60);
  return { meses, dias, horas, minutos, segundos: resto - minutos * 60, chegou: false };
}

/** Dias inteiros de `hoje` até `data` (ambas ISO). Negativo se já passou. */
export function diasAte(data: string, hoje: string): number {
  return Math.round((Date.parse(data) - Date.parse(hoje)) / 86_400_000);
}

/** Resumo dos Lançamentos Casal para o Início. */
export interface ResumoCasalInicio {
  /** false = o saldo inicial ainda não foi informado. */
  configurado: boolean;
  saldoHoje: number;
  faixaHoje: Faixa;
  saldoFimDoMes: number;
  faixaFimDoMes: Faixa;
  diario: SituacaoDiario;
  pendentes: number;
  /** Saldo no fim de cada mês, do mês atual a 11 meses depois. */
  projecao: ResumoMesCasal[];
  gastosDoMes: ItemRanking[];
  totalInvestido: number;
  /** Guardado (aportes − resgates) por mês, últimos 6 meses. */
  guardadoPorMes: ValorNoMes[];
}

export interface ResumoInicio {
  visibilidade: Visibilidade;
  convidados: Totais;
  respostas: { confirmados: number; pendentes: number; naoVao: number };
  familias: ItemRanking[];
  /** Ausente se não houver contrato chamado "Buffet". */
  buffet?: ResumoContrato;
  contratos: ResumoContrato[];
  totaisFinanceiro: TotaisFinanceiro;
  pagamentosPorMes: ValorNoMes[];
  casal: ResumoCasalInicio;
  avisos: Atividade[];
}

export function resumirCasalParaInicio(r: ReturnType<typeof calcularDias>, hoje: string, configurado: boolean) {
  const diaHoje = r.dias.find((d) => d.data === hoje) ?? r.dias[r.dias.length - 1];
  const fimMes = r.dias.filter((d) => d.data.startsWith(hoje.slice(0, 7))).at(-1) ?? r.dias[r.dias.length - 1];
  return {
    configurado,
    saldoHoje: diaHoje?.saldo ?? 0,
    faixaHoje: diaHoje?.faixa ?? ("atencao" as Faixa),
    saldoFimDoMes: fimMes?.saldo ?? 0,
    faixaFimDoMes: fimMes?.faixa ?? ("atencao" as Faixa),
    diario: r.diario,
    pendentes: r.pendentes.length,
  };
}

/** Tudo o que a tela inicial mostra, para a pessoa logada. */
export async function montarInicio(
  planilha: AcessoPlanilha,
  email: string,
  hoje: string,
): Promise<ResumoInicio> {
  const [visibilidade, convidados, familias, financeiro, casal, avisos] = await Promise.all([
    lerVisibilidade(planilha, email),
    listarConvidados(planilha),
    listarFamilias(planilha),
    resumirFinanceiro(planilha, hoje),
    carregarCasal(planilha),
    listarAtividades(planilha, 6),
  ]);

  const configurado = Boolean(casal.config.dataInicial);
  const calc = calcularDias(paraCalculo(casal, hoje, 11));
  const mesHoje = hoje.slice(0, 7);
  const meses = resumirMeses(calc.dias, casal.movimentos);
  const totalInvestido = casal.investimentos.reduce(
    (t, i) => t + saldoInvestimento(casal.movimentos.filter((m) => m.investimentoId === i.id)),
    0,
  );

  return {
    visibilidade,
    convidados: calcularTotais(convidados),
    respostas: respostas(convidados),
    familias: convidadosPorFamilia(convidados, familias),
    buffet: acharBuffet(financeiro.resumos),
    // Itens planejados (ainda sem contrato) ficam no Orçamento do Financeiro.
    contratos: financeiro.resumos.filter((r) => r.contrato.situacao !== "planejado"),
    totaisFinanceiro: financeiro.totais,
    pagamentosPorMes: somarPorMes(financeiro.resumos.flatMap((r) => r.pagamentos)),
    casal: {
      ...resumirCasalParaInicio(
        { ...calc, dias: calc.dias.filter((d) => d.data <= `${mesHoje}-31`) },
        hoje,
        configurado,
      ),
      projecao: meses.filter((m) => m.mes >= mesHoje),
      gastosDoMes: gastosPorCategoria(casal.lancamentos, casal.categorias, mesHoje),
      totalInvestido: Math.round(totalInvestido * 100) / 100,
      guardadoPorMes: meses.filter((m) => m.mes <= mesHoje).slice(-6).map((m) => ({ mes: m.mes, valor: m.guardado })),
    },
    avisos,
  };
}
