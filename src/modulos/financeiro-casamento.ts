import { lerValor, normalizarTexto, valorParaPlanilha } from "@/lib/formato";
import type { AcessoPlanilha, DefinicaoAba, Registro } from "@/lib/planilha/tipos";

export const ABA_CONTRATOS: DefinicaoAba = {
  nome: "Contratos",
  colunas: ["id", "nome", "valor_total", "prazo", "situacao", "observacao", "categoria", "valor_orcado"],
};

export const ABA_PAGAMENTOS: DefinicaoAba = {
  nome: "Financeiro Casamento",
  colunas: ["id", "data", "contrato_id", "tipo", "valor", "observacao"],
};

/** `planejado`: item orçado que ainda não virou contrato (vestido, alianças, lua de mel…). */
export type Situacao = "planejado" | "em_aberto" | "quitado";
export type TipoPagamento = "entrada" | "parcela";

export interface Contrato {
  id: string;
  nome: string;
  valorTotal: number;
  /** Data ISO limite para quitar. */
  prazo: string;
  situacao: Situacao;
  observacao: string;
  /** Frente do casamento (ex.: "Buffet & Festa"). Vazio = "Geral". */
  categoria: string;
  /** Meta orçada para o item (0 = não informada). */
  valorOrcado: number;
}

/** Categorias sugeridas no formulário (dá para digitar outra). */
export const CATEGORIAS_CASAMENTO = [
  "Buffet & Festa",
  "Foto & Vídeo",
  "Decoração & Flores",
  "Trajes & Beleza",
  "Música & Cerimônia",
  "Papelaria & Lembrancinhas",
  "Lua de Mel",
  "Casa & Outros",
];

/** Categoria usada quando o contrato não tem uma. */
export const CATEGORIA_GERAL = "Geral";

/** Prazo assumido para um item planejado sem prazo: a véspera do casamento. */
export const PRAZO_PLANEJADO_PADRAO = "2027-06-25";

export interface Pagamento {
  id: string;
  data: string;
  contratoId: string;
  tipo: TipoPagamento;
  valor: number;
  observacao: string;
}

export type DadosContrato = Omit<Contrato, "id" | "categoria" | "valorOrcado"> & {
  categoria?: string;
  valorOrcado?: number;
};
export type DadosPagamento = Omit<Pagamento, "id">;

// ---------- conversão ----------

function contratoDeRegistro(r: Registro): Contrato {
  return {
    id: r.id,
    nome: r.nome.trim(),
    valorTotal: lerValor(r.valor_total),
    prazo: r.prazo,
    situacao: r.situacao === "quitado" ? "quitado" : r.situacao === "planejado" ? "planejado" : "em_aberto",
    observacao: r.observacao,
    categoria: (r.categoria ?? "").trim(),
    valorOrcado: r.valor_orcado ? lerValor(r.valor_orcado) : 0,
  };
}

function pagamentoDeRegistro(r: Registro): Pagamento {
  return {
    id: r.id,
    data: r.data,
    contratoId: r.contrato_id,
    tipo: r.tipo === "entrada" ? "entrada" : "parcela",
    valor: lerValor(r.valor),
    observacao: r.observacao,
  };
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function validarContrato(d: DadosContrato): DadosContrato {
  const nome = d.nome.replace(/\s+/g, " ").trim();
  if (!nome) throw new Error("Informe o nome do contrato.");
  const valorOrcado = d.valorOrcado ?? 0;
  if (!Number.isFinite(valorOrcado) || valorOrcado < 0) throw new Error("O valor orçado não pode ser negativo.");
  const categoria = (d.categoria ?? "").replace(/\s+/g, " ").trim();
  let prazo = d.prazo;
  if (d.situacao === "planejado") {
    // Item ainda sem contrato: basta o valor estimado.
    if (!(d.valorTotal >= 0)) throw new Error("O valor total não pode ser negativo.");
    if (!(d.valorTotal > 0) && !(valorOrcado > 0)) throw new Error("Informe o valor orçado (estimado) do item planejado.");
    if (!prazo) prazo = PRAZO_PLANEJADO_PADRAO;
  } else if (!(d.valorTotal > 0)) {
    throw new Error("O valor total precisa ser maior que zero.");
  }
  if (!ISO.test(prazo)) throw new Error("Informe o prazo para quitar.");
  return { ...d, nome, prazo, categoria, valorOrcado, observacao: d.observacao.trim() };
}

export function validarPagamento(d: DadosPagamento): DadosPagamento {
  if (!ISO.test(d.data)) throw new Error("Informe a data do pagamento.");
  if (!d.contratoId) throw new Error("Escolha o contrato.");
  if (!(d.valor > 0)) throw new Error("O valor precisa ser maior que zero.");
  return { ...d, observacao: d.observacao.trim() };
}

// ---------- cálculos ----------

const centavos = (valor: number) => Math.round(valor * 100);

/**
 * Meses do mês atual até o mês do prazo, contando os dois.
 * O mês atual só sai da conta quando termina (mesmo que já tenha pagamento).
 * Ex.: hoje 2026-11-05, prazo 2027-06-25 → 8 (nov a jun). Prazo em mês passado → 0.
 */
export function mesesRestantes(hoje: string, prazo: string): number {
  const [anoH, mesH] = hoje.split("-").map(Number);
  const [anoP, mesP] = prazo.split("-").map(Number);
  return Math.max(0, anoP * 12 + mesP - (anoH * 12 + mesH) + 1);
}

/** Meta do item: o valor orçado; sem ele, o próprio valor total (contratos antigos não "estouram"). */
export function orcadoEfetivo(c: Pick<Contrato, "valorOrcado" | "valorTotal">): number {
  return c.valorOrcado > 0 ? c.valorOrcado : c.valorTotal;
}

/** Categoria para agrupar (vazio = "Geral"). */
export function categoriaDoContrato(c: Pick<Contrato, "categoria">): string {
  return c.categoria.trim() || CATEGORIA_GERAL;
}

export interface ResumoContrato {
  contrato: Contrato;
  pagamentos: Pagamento[];
  pago: number;
  saldo: number;
  meses: number;
  valorMensal: number;
  quitado: boolean;
  /** Prazo já passou e ainda há saldo. */
  prazoVencido: boolean;
}

export function resumirContrato(
  contrato: Contrato,
  todosPagamentos: Pagamento[],
  hoje: string,
): ResumoContrato {
  const pagamentos = todosPagamentos
    .filter((p) => p.contratoId === contrato.id)
    .sort((a, b) => a.data.localeCompare(b.data));
  const pagoCent = pagamentos.reduce((soma, p) => soma + centavos(p.valor), 0);
  const planejado = contrato.situacao === "planejado";
  // Planejado sem valor fechado: o saldo previsto é o valor orçado.
  const referencia = planejado && !(contrato.valorTotal > 0) ? contrato.valorOrcado : contrato.valorTotal;
  const saldoCent = centavos(referencia) - pagoCent;
  const meses = mesesRestantes(hoje, contrato.prazo);
  const prazoVencido = saldoCent > 0 && hoje > contrato.prazo;

  let valorMensalCent = 0;
  if (saldoCent > 0) valorMensalCent = prazoVencido || meses === 0 ? saldoCent : Math.ceil(saldoCent / meses);

  return {
    contrato,
    pagamentos,
    pago: pagoCent / 100,
    saldo: Math.max(0, saldoCent) / 100,
    meses: prazoVencido ? 0 : meses,
    valorMensal: valorMensalCent / 100,
    quitado: !planejado && (saldoCent <= 0 || contrato.situacao === "quitado"),
    prazoVencido,
  };
}

export interface TotaisFinanceiro {
  valorTotal: number;
  pago: number;
  restante: number;
}

/** Totais só dos contratos fechados (os planejados ficam no Orçamento). */
export function totalizar(resumos: ResumoContrato[]): TotaisFinanceiro {
  const fechados = resumos.filter((r) => r.contrato.situacao !== "planejado");
  const soma = (f: (r: ResumoContrato) => number) =>
    fechados.reduce((total, r) => total + centavos(f(r)), 0) / 100;
  return {
    valorTotal: soma((r) => r.contrato.valorTotal),
    pago: soma((r) => r.pago),
    restante: soma((r) => (r.quitado ? 0 : r.saldo)),
  };
}

/** Localiza o contrato do buffet pelo nome (usado na tela inicial). */
export function acharBuffet(resumos: ResumoContrato[]): ResumoContrato | undefined {
  return resumos.find((r) => normalizarTexto(r.contrato.nome) === "buffet");
}

// ---------- operações na planilha ----------

export async function listarContratos(planilha: AcessoPlanilha): Promise<Contrato[]> {
  return (await planilha.listar(ABA_CONTRATOS)).map(contratoDeRegistro);
}

export async function listarPagamentos(planilha: AcessoPlanilha): Promise<Pagamento[]> {
  return (await planilha.listar(ABA_PAGAMENTOS)).map(pagamentoDeRegistro);
}

/** Resumo de todos os contratos (em aberto primeiro, depois por nome). */
export async function resumirFinanceiro(
  planilha: AcessoPlanilha,
  hoje: string,
): Promise<{ resumos: ResumoContrato[]; totais: TotaisFinanceiro }> {
  const [contratos, pagamentos] = await Promise.all([
    listarContratos(planilha),
    listarPagamentos(planilha),
  ]);
  const resumos = contratos
    .map((c) => resumirContrato(c, pagamentos, hoje))
    .sort((a, b) => Number(a.quitado) - Number(b.quitado) || a.contrato.nome.localeCompare(b.contrato.nome, "pt-BR"));
  return { resumos, totais: totalizar(resumos) };
}

function contratoParaDados(d: DadosContrato): Record<string, string> {
  return {
    nome: d.nome,
    valor_total: valorParaPlanilha(d.valorTotal),
    prazo: d.prazo,
    situacao: d.situacao,
    observacao: d.observacao,
    categoria: d.categoria ?? "",
    valor_orcado: d.valorOrcado && d.valorOrcado > 0 ? valorParaPlanilha(d.valorOrcado) : "",
  };
}

function pagamentoParaDados(d: DadosPagamento): Record<string, string> {
  return {
    data: d.data,
    contrato_id: d.contratoId,
    tipo: d.tipo,
    valor: valorParaPlanilha(d.valor),
    observacao: d.observacao,
  };
}

export async function adicionarContrato(planilha: AcessoPlanilha, d: DadosContrato): Promise<Contrato> {
  return contratoDeRegistro(await planilha.adicionar(ABA_CONTRATOS, contratoParaDados(validarContrato(d))));
}

export async function editarContrato(
  planilha: AcessoPlanilha,
  id: string,
  d: DadosContrato,
): Promise<Contrato> {
  return contratoDeRegistro(
    await planilha.atualizar(ABA_CONTRATOS, id, contratoParaDados(validarContrato(d))),
  );
}

/** Exclui o contrato e os pagamentos dele. */
export async function excluirContrato(planilha: AcessoPlanilha, id: string): Promise<void> {
  const pagamentos = (await listarPagamentos(planilha)).filter((p) => p.contratoId === id);
  // Exclui de baixo para cima para não depender da posição das linhas.
  for (const p of pagamentos.reverse()) await planilha.excluir(ABA_PAGAMENTOS, p.id);
  await planilha.excluir(ABA_CONTRATOS, id);
}

export async function adicionarPagamento(planilha: AcessoPlanilha, d: DadosPagamento): Promise<Pagamento> {
  return pagamentoDeRegistro(
    await planilha.adicionar(ABA_PAGAMENTOS, pagamentoParaDados(validarPagamento(d))),
  );
}

export async function editarPagamento(
  planilha: AcessoPlanilha,
  id: string,
  d: DadosPagamento,
): Promise<Pagamento> {
  return pagamentoDeRegistro(
    await planilha.atualizar(ABA_PAGAMENTOS, id, pagamentoParaDados(validarPagamento(d))),
  );
}

export async function excluirPagamento(planilha: AcessoPlanilha, id: string): Promise<void> {
  await planilha.excluir(ABA_PAGAMENTOS, id);
}
