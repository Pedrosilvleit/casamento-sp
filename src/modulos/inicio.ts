import type { AcessoPlanilha } from "@/lib/planilha/tipos";
import { calcularTotais, listarConvidados, type Totais } from "./convidados";
import { acharBuffet, resumirFinanceiro, type ResumoContrato } from "./financeiro-casamento";
import { listarLancamentos, resumirMes, type ResumoMes } from "./financeiro-casados";
import { lerVisibilidade, type Visibilidade } from "./preferencias";

/** Data do casamento (ISO). */
export const DATA_CASAMENTO = "2027-07-25";

/** Dias inteiros de `hoje` até `data` (ambas ISO). Negativo se já passou. */
export function diasAte(data: string, hoje: string): number {
  return Math.round((Date.parse(data) - Date.parse(hoje)) / 86_400_000);
}

export interface ResumoInicio {
  visibilidade: Visibilidade;
  convidados: Totais;
  /** Ausente se não houver contrato chamado "Buffet". */
  buffet?: ResumoContrato;
  casadosMesAtual: ResumoMes;
}

/** Tudo o que a tela inicial mostra, para a pessoa logada. */
export async function montarInicio(
  planilha: AcessoPlanilha,
  email: string,
  hoje: string,
): Promise<ResumoInicio> {
  const [visibilidade, convidados, financeiro, lancamentos] = await Promise.all([
    lerVisibilidade(planilha, email),
    listarConvidados(planilha),
    resumirFinanceiro(planilha, hoje),
    listarLancamentos(planilha),
  ]);
  return {
    visibilidade,
    convidados: calcularTotais(convidados),
    buffet: acharBuffet(financeiro.resumos),
    casadosMesAtual: resumirMes(hoje.slice(0, 7), lancamentos),
  };
}
