import type { AcessoPlanilha } from "@/lib/planilha/tipos";
import { calcularDias, type Faixa, type SituacaoDiario } from "./casal-calculo";
import { carregarCasal, paraCalculo } from "./casal";
import { calcularTotais, listarConvidados, type Totais } from "./convidados";
import { acharBuffet, resumirFinanceiro, type ResumoContrato } from "./financeiro-casamento";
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
}

export interface ResumoInicio {
  visibilidade: Visibilidade;
  convidados: Totais;
  /** Ausente se não houver contrato chamado "Buffet". */
  buffet?: ResumoContrato;
  casal: ResumoCasalInicio;
}

export function resumirCasalParaInicio(r: ReturnType<typeof calcularDias>, hoje: string, configurado: boolean): ResumoCasalInicio {
  const diaHoje = r.dias.find((d) => d.data === hoje) ?? r.dias[r.dias.length - 1];
  const fim = r.dias[r.dias.length - 1];
  return {
    configurado,
    saldoHoje: diaHoje?.saldo ?? 0,
    faixaHoje: diaHoje?.faixa ?? "atencao",
    saldoFimDoMes: fim?.saldo ?? 0,
    faixaFimDoMes: fim?.faixa ?? "atencao",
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
  const [visibilidade, convidados, financeiro, casal] = await Promise.all([
    lerVisibilidade(planilha, email),
    listarConvidados(planilha),
    resumirFinanceiro(planilha, hoje),
    carregarCasal(planilha),
  ]);
  return {
    visibilidade,
    convidados: calcularTotais(convidados),
    buffet: acharBuffet(financeiro.resumos),
    casal: resumirCasalParaInicio(
      calcularDias(paraCalculo(casal, hoje, 0)),
      hoje,
      Boolean(casal.config.dataInicial),
    ),
  };
}
