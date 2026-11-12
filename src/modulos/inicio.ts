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
    contratos: financeiro.resumos,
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
