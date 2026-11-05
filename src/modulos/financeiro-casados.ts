import { lerValor, valorParaPlanilha } from "@/lib/formato";
import type { AcessoPlanilha, DefinicaoAba, Registro } from "@/lib/planilha/tipos";

export const ABA_CASADOS: DefinicaoAba = {
  nome: "Financeiro Casados",
  colunas: ["id", "data", "tipo", "descricao", "categoria", "valor"],
};

export type TipoLancamento = "entrada" | "saida";

export interface Lancamento {
  id: string;
  data: string;
  tipo: TipoLancamento;
  descricao: string;
  categoria: string;
  valor: number;
}

export type DadosLancamento = Omit<Lancamento, "id">;

const NOMES_MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** "2026-11" → "novembro de 2026". */
export function nomeDoMes(mes: string): string {
  const [ano, numero] = mes.split("-").map(Number);
  return `${NOMES_MESES[numero - 1]} de ${ano}`;
}

function deRegistro(r: Registro): Lancamento {
  return {
    id: r.id,
    data: r.data,
    tipo: r.tipo === "entrada" ? "entrada" : "saida",
    descricao: r.descricao,
    categoria: r.categoria,
    valor: lerValor(r.valor),
  };
}

export function validarLancamento(d: DadosLancamento): DadosLancamento {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.data)) throw new Error("Informe a data.");
  const descricao = d.descricao.replace(/\s+/g, " ").trim();
  if (!descricao) throw new Error("Informe a descrição.");
  if (!(d.valor > 0)) throw new Error("O valor precisa ser maior que zero.");
  return { ...d, descricao, categoria: d.categoria.replace(/\s+/g, " ").trim() };
}

const centavos = (valor: number) => Math.round(valor * 100);

export interface ResumoMes {
  /** "AAAA-MM" */
  mes: string;
  entradas: number;
  saidas: number;
  saldo: number;
  lancamentos: Lancamento[];
}

/** Resumo por mês, do mais recente para o mais antigo; lançamentos do mês por data. */
export function resumirPorMes(lancamentos: Lancamento[]): ResumoMes[] {
  const porMes = new Map<string, Lancamento[]>();
  for (const l of lancamentos) {
    const mes = l.data.slice(0, 7);
    porMes.set(mes, [...(porMes.get(mes) ?? []), l]);
  }
  return [...porMes.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([mes, doMes]) => resumirMes(mes, doMes));
}

export function resumirMes(mes: string, lancamentos: Lancamento[]): ResumoMes {
  const doMes = lancamentos
    .filter((l) => l.data.startsWith(mes))
    .sort((a, b) => a.data.localeCompare(b.data));
  const soma = (tipo: TipoLancamento) =>
    doMes.filter((l) => l.tipo === tipo).reduce((t, l) => t + centavos(l.valor), 0);
  const entradas = soma("entrada");
  const saidas = soma("saida");
  return { mes, entradas: entradas / 100, saidas: saidas / 100, saldo: (entradas - saidas) / 100, lancamentos: doMes };
}

/** Saldo acumulado de todos os lançamentos até o fim do mês atual (ignora datas futuras). */
export function saldoAcumulado(lancamentos: Lancamento[], hoje: string): number {
  const mesAtual = hoje.slice(0, 7);
  return (
    lancamentos
      .filter((l) => l.data.slice(0, 7) <= mesAtual)
      .reduce((t, l) => t + (l.tipo === "entrada" ? 1 : -1) * centavos(l.valor), 0) / 100
  );
}

export async function listarLancamentos(planilha: AcessoPlanilha): Promise<Lancamento[]> {
  return (await planilha.listar(ABA_CASADOS)).map(deRegistro);
}

function paraDados(d: DadosLancamento): Record<string, string> {
  return {
    data: d.data,
    tipo: d.tipo,
    descricao: d.descricao,
    categoria: d.categoria,
    valor: valorParaPlanilha(d.valor),
  };
}

export async function adicionarLancamento(planilha: AcessoPlanilha, d: DadosLancamento): Promise<Lancamento> {
  return deRegistro(await planilha.adicionar(ABA_CASADOS, paraDados(validarLancamento(d))));
}

export async function editarLancamento(
  planilha: AcessoPlanilha,
  id: string,
  d: DadosLancamento,
): Promise<Lancamento> {
  return deRegistro(await planilha.atualizar(ABA_CASADOS, id, paraDados(validarLancamento(d))));
}

export async function excluirLancamento(planilha: AcessoPlanilha, id: string): Promise<void> {
  await planilha.excluir(ABA_CASADOS, id);
}
