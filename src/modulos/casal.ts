import { lerValor, normalizarTexto, valorParaPlanilha } from "@/lib/formato";
import type { AcessoPlanilha, DefinicaoAba, Registro } from "@/lib/planilha/tipos";
import { analisarCiclo, type DadosCiclo, type ResultadoCiclo } from "./casal-ciclo";
import {
  calcularDias,
  somarDias,
  somarMeses,
  type CategoriaCalculo,
  type ContaFixaCalculo,
  type DadosCalculo,
  type LancamentoCalculo,
  type MovimentoCalculo,
  type TipoMovimento,
  saldoInvestimento,
} from "./casal-calculo";

// ---------- abas ----------

export const ABA_LANCAMENTOS_CASAL: DefinicaoAba = {
  nome: "Lançamentos Casal",
  colunas: ["id", "data", "tipo", "valor", "categoria_id", "descricao", "fixo_id", "autor"],
};
export const ABA_CATEGORIAS: DefinicaoAba = {
  nome: "Categorias",
  colunas: ["id", "nome", "tipo", "diario", "media_mensal"],
};
export const ABA_CONTAS_FIXAS: DefinicaoAba = {
  nome: "Contas Fixas",
  colunas: ["id", "descricao", "tipo", "valor", "dia", "categoria_id", "inicio", "fim"],
};
export const ABA_INVESTIMENTOS: DefinicaoAba = {
  nome: "Investimentos",
  colunas: ["id", "nome", "tipo", "taxa_mensal", "observacao", "finalidade"],
};
export const ABA_MOVIMENTOS_INVESTIMENTO: DefinicaoAba = {
  nome: "Movimentos Investimentos",
  colunas: ["id", "investimento_id", "data", "tipo", "valor", "observacao"],
};
export const ABA_CONFIG_CASAL: DefinicaoAba = {
  nome: "Config Casal",
  colunas: ["id", "chave", "valor"],
};

export const ABAS_CASAL = [
  ABA_LANCAMENTOS_CASAL,
  ABA_CATEGORIAS,
  ABA_CONTAS_FIXAS,
  ABA_INVESTIMENTOS,
  ABA_MOVIMENTOS_INVESTIMENTO,
  ABA_CONFIG_CASAL,
];

// ---------- tipos ----------

export interface Categoria extends CategoriaCalculo {
  nome: string;
}
export interface LancamentoCasal extends LancamentoCalculo {
  autor: string;
}
export interface ContaFixa extends ContaFixaCalculo {
  categoriaId: string;
}
export type Finalidade = "casamento" | "a_decidir" | "outros";
export interface Investimento {
  id: string;
  nome: string;
  tipo: string;
  /** Rendimento esperado em % ao mês (0 = não informado). */
  taxaMensal: number;
  observacao: string;
  finalidade: Finalidade;
}
export interface MovimentoInvestimento extends MovimentoCalculo {
  id: string;
  investimentoId: string;
  observacao: string;
}
export interface ConfigCasal {
  saldoInicial: number;
  /** Vazio = ainda não configurado. */
  dataInicial: string;
}

const tipoMov = (v: string): TipoMovimento => (v === "entrada" ? "entrada" : "saida");
const numero = (v: string) => (v ? lerValor(v) : 0);
const dataValida = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));
const mesValido = (m: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m);

function exigirValor(valor: number, rotulo = "o valor"): number {
  if (!Number.isFinite(valor) || valor <= 0) throw new Error(`Informe ${rotulo} (maior que zero).`);
  return Math.round(valor * 100) / 100;
}

// ---------- categorias ----------

const categoriaDe = (r: Registro): Categoria => ({
  id: r.id,
  nome: r.nome.trim(),
  tipo: tipoMov(r.tipo),
  diario: r.diario === "sim",
  mediaMensal: numero(r.media_mensal),
});

export async function listarCategorias(planilha: AcessoPlanilha): Promise<Categoria[]> {
  return (await planilha.listar(ABA_CATEGORIAS))
    .map(categoriaDe)
    .sort((a, b) => a.tipo.localeCompare(b.tipo) || a.nome.localeCompare(b.nome, "pt-BR"));
}

export type DadosCategoria = Omit<Categoria, "id">;

function validarCategoria(d: DadosCategoria, outras: Categoria[], id?: string): Record<string, string> {
  const nome = d.nome.replace(/\s+/g, " ").trim();
  if (!nome) throw new Error("Informe o nome da categoria.");
  if (outras.some((c) => c.id !== id && normalizarTexto(c.nome) === normalizarTexto(nome) && c.tipo === d.tipo)) {
    throw new Error(`Já existe a categoria “${nome}”.`);
  }
  const media = Number.isFinite(d.mediaMensal) && d.mediaMensal > 0 ? d.mediaMensal : 0;
  const diario = d.tipo === "saida" && d.diario;
  return { nome, tipo: d.tipo, diario: diario ? "sim" : "nao", media_mensal: valorParaPlanilha(media) };
}

export async function salvarCategoria(planilha: AcessoPlanilha, d: DadosCategoria, id?: string): Promise<Categoria> {
  const linha = validarCategoria(d, await listarCategorias(planilha), id);
  return categoriaDe(id ? await planilha.atualizar(ABA_CATEGORIAS, id, linha) : await planilha.adicionar(ABA_CATEGORIAS, linha));
}

export async function excluirCategoria(planilha: AcessoPlanilha, id: string): Promise<void> {
  const emUso = (await listarLancamentosCasal(planilha)).some((l) => l.categoriaId === id);
  if (emUso) throw new Error("Essa categoria tem lançamentos. Mude a categoria deles antes de excluir.");
  await planilha.excluir(ABA_CATEGORIAS, id);
}

/** Categorias sugeridas para começar (criadas só se ainda não houver nenhuma). */
export const CATEGORIAS_SUGERIDAS: DadosCategoria[] = [
  { nome: "Salário", tipo: "entrada", diario: false, mediaMensal: 0 },
  { nome: "Outras entradas", tipo: "entrada", diario: false, mediaMensal: 0 },
  { nome: "Comida", tipo: "saida", diario: true, mediaMensal: 0 },
  { nome: "Mercado", tipo: "saida", diario: true, mediaMensal: 0 },
  { nome: "Transporte", tipo: "saida", diario: true, mediaMensal: 0 },
  { nome: "Gasolina", tipo: "saida", diario: true, mediaMensal: 0 },
  { nome: "Passeio", tipo: "saida", diario: true, mediaMensal: 0 },
  { nome: "Contas da casa", tipo: "saida", diario: false, mediaMensal: 0 },
  { nome: "Assinaturas", tipo: "saida", diario: false, mediaMensal: 0 },
  { nome: "Cartão de crédito", tipo: "saida", diario: false, mediaMensal: 0 },
  { nome: "Outros gastos", tipo: "saida", diario: false, mediaMensal: 0 },
];

export async function criarCategoriasSugeridas(planilha: AcessoPlanilha): Promise<number> {
  if ((await listarCategorias(planilha)).length > 0) return 0;
  await planilha.adicionarVarios(
    ABA_CATEGORIAS,
    CATEGORIAS_SUGERIDAS.map((c) => ({ nome: c.nome, tipo: c.tipo, diario: c.diario ? "sim" : "nao", media_mensal: "0.00" })),
  );
  return CATEGORIAS_SUGERIDAS.length;
}

/**
 * Média real por mês de cada categoria, nos `meses` meses completos antes do mês de hoje
 * (só meses em que já havia controle). Serve para comparar com a média planejada.
 */
export function mediaRealPorCategoria(
  lancamentos: LancamentoCalculo[],
  hoje: string,
  dataInicial: string,
  meses = 3,
): Map<string, number> {
  const fim = somarMeses(hoje.slice(0, 7), -1);
  const lista: string[] = [];
  for (let i = 0; i < meses; i++) {
    const m = somarMeses(fim, -i);
    if (!dataInicial || m >= dataInicial.slice(0, 7)) lista.push(m);
  }
  const totais = new Map<string, number>();
  if (lista.length === 0) return totais;
  for (const l of lancamentos) {
    if (!lista.includes(l.data.slice(0, 7))) continue;
    totais.set(l.categoriaId, (totais.get(l.categoriaId) ?? 0) + Math.round(l.valor * 100));
  }
  return new Map([...totais].map(([id, c]) => [id, Math.round(c / lista.length) / 100]));
}

// ---------- lançamentos ----------

const lancamentoDe = (r: Registro): LancamentoCasal => ({
  id: r.id,
  data: r.data,
  tipo: tipoMov(r.tipo),
  valor: numero(r.valor),
  categoriaId: r.categoria_id,
  descricao: r.descricao,
  fixoId: r.fixo_id,
  autor: r.autor,
});

export async function listarLancamentosCasal(planilha: AcessoPlanilha): Promise<LancamentoCasal[]> {
  return (await planilha.listar(ABA_LANCAMENTOS_CASAL))
    .map(lancamentoDe)
    .sort((a, b) => a.data.localeCompare(b.data));
}

export type DadosLancamentoCasal = Omit<LancamentoCasal, "id" | "autor">;

async function validarLancamento(planilha: AcessoPlanilha, d: DadosLancamentoCasal): Promise<Record<string, string>> {
  if (!dataValida(d.data)) throw new Error("Informe a data.");
  const valor = exigirValor(d.valor);
  const categoria = (await listarCategorias(planilha)).find((c) => c.id === d.categoriaId);
  if (!categoria) throw new Error("Escolha a categoria.");
  if (categoria.tipo !== d.tipo) {
    throw new Error(`A categoria “${categoria.nome}” é de ${categoria.tipo === "entrada" ? "entrada" : "saída"}.`);
  }
  return {
    data: d.data,
    tipo: d.tipo,
    valor: valorParaPlanilha(valor),
    categoria_id: d.categoriaId,
    descricao: d.descricao.trim() || categoria.nome,
    fixo_id: d.fixoId ?? "",
  };
}

export async function adicionarLancamentoCasal(
  planilha: AcessoPlanilha,
  d: DadosLancamentoCasal,
  autor: string,
): Promise<LancamentoCasal> {
  const linha = await validarLancamento(planilha, d);
  return lancamentoDe(await planilha.adicionar(ABA_LANCAMENTOS_CASAL, { ...linha, autor: autor.trim().toLowerCase() }));
}

export async function editarLancamentoCasal(
  planilha: AcessoPlanilha,
  id: string,
  d: DadosLancamentoCasal,
): Promise<LancamentoCasal> {
  return lancamentoDe(await planilha.atualizar(ABA_LANCAMENTOS_CASAL, id, await validarLancamento(planilha, d)));
}

export async function excluirLancamentoCasal(planilha: AcessoPlanilha, id: string): Promise<void> {
  await planilha.excluir(ABA_LANCAMENTOS_CASAL, id);
}

// ---------- contas fixas ----------

const fixoDe = (r: Registro): ContaFixa => ({
  id: r.id,
  descricao: r.descricao,
  tipo: tipoMov(r.tipo),
  valor: numero(r.valor),
  dia: Number(r.dia) || 1,
  categoriaId: r.categoria_id,
  inicio: r.inicio,
  fim: r.fim,
});

export async function listarContasFixas(planilha: AcessoPlanilha): Promise<ContaFixa[]> {
  return (await planilha.listar(ABA_CONTAS_FIXAS))
    .map(fixoDe)
    .sort((a, b) => a.dia - b.dia || a.descricao.localeCompare(b.descricao, "pt-BR"));
}

export type DadosContaFixa = Omit<ContaFixa, "id">;

async function validarFixo(planilha: AcessoPlanilha, d: DadosContaFixa): Promise<Record<string, string>> {
  const descricao = d.descricao.replace(/\s+/g, " ").trim();
  if (!descricao) throw new Error("Informe a descrição (ex.: Salário, Aluguel).");
  const valor = exigirValor(d.valor);
  const dia = Math.trunc(d.dia);
  if (!(dia >= 1 && dia <= 31)) throw new Error("O dia deve ser de 1 a 31.");
  if (!mesValido(d.inicio)) throw new Error("Informe o mês de início.");
  if (d.fim && (!mesValido(d.fim) || d.fim < d.inicio)) throw new Error("O mês final deve ser depois do início.");
  const categoria = (await listarCategorias(planilha)).find((c) => c.id === d.categoriaId);
  if (!categoria) throw new Error("Escolha a categoria.");
  if (categoria.tipo !== d.tipo) throw new Error(`A categoria “${categoria.nome}” não é do mesmo tipo.`);
  return {
    descricao,
    tipo: d.tipo,
    valor: valorParaPlanilha(valor),
    dia: String(dia),
    categoria_id: d.categoriaId,
    inicio: d.inicio,
    fim: d.fim ?? "",
  };
}

export async function salvarContaFixa(planilha: AcessoPlanilha, d: DadosContaFixa, id?: string): Promise<ContaFixa> {
  const linha = await validarFixo(planilha, d);
  return fixoDe(id ? await planilha.atualizar(ABA_CONTAS_FIXAS, id, linha) : await planilha.adicionar(ABA_CONTAS_FIXAS, linha));
}

export async function excluirContaFixa(planilha: AcessoPlanilha, id: string): Promise<void> {
  await planilha.excluir(ABA_CONTAS_FIXAS, id);
}

/** Confirma uma conta fixa num dia: vira um lançamento ligado a ela. */
export async function confirmarContaFixa(
  planilha: AcessoPlanilha,
  fixoId: string,
  data: string,
  valor: number,
  autor: string,
): Promise<LancamentoCasal> {
  const fixo = (await listarContasFixas(planilha)).find((f) => f.id === fixoId);
  if (!fixo) throw new Error("Conta fixa não encontrada.");
  return adicionarLancamentoCasal(
    planilha,
    { data, tipo: fixo.tipo, valor, categoriaId: fixo.categoriaId, descricao: fixo.descricao, fixoId },
    autor,
  );
}

// ---------- investimentos ----------

// Vazio (linhas antigas) = casamento.
const finalidadeDe = (v: string | undefined): Finalidade => (v === "a_decidir" || v === "outros" ? v : "casamento");

const investimentoDe = (r: Registro): Investimento => ({
  id: r.id,
  nome: r.nome.trim(),
  tipo: r.tipo,
  taxaMensal: numero(r.taxa_mensal),
  observacao: r.observacao,
  finalidade: finalidadeDe(r.finalidade),
});

const movimentoDe = (r: Registro): MovimentoInvestimento => ({
  id: r.id,
  investimentoId: r.investimento_id,
  data: r.data,
  tipo: r.tipo === "resgate" ? "resgate" : r.tipo === "saldo" ? "saldo" : "aporte",
  valor: numero(r.valor),
  observacao: r.observacao,
});

export async function listarInvestimentos(planilha: AcessoPlanilha): Promise<Investimento[]> {
  return (await planilha.listar(ABA_INVESTIMENTOS))
    .map(investimentoDe)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export async function listarMovimentos(planilha: AcessoPlanilha): Promise<MovimentoInvestimento[]> {
  return (await planilha.listar(ABA_MOVIMENTOS_INVESTIMENTO))
    .map(movimentoDe)
    .sort((a, b) => a.data.localeCompare(b.data));
}

export type DadosInvestimento = Omit<Investimento, "id" | "finalidade"> & { finalidade?: Finalidade };

export async function salvarInvestimento(planilha: AcessoPlanilha, d: DadosInvestimento, id?: string): Promise<Investimento> {
  const nome = d.nome.replace(/\s+/g, " ").trim();
  if (!nome) throw new Error("Informe o nome do investimento (ex.: Caixinha Nubank).");
  const taxa = Number.isFinite(d.taxaMensal) && d.taxaMensal > 0 ? d.taxaMensal : 0;
  if (taxa > 20) throw new Error("A taxa é ao mês, em %. Ex.: 0,9 para 0,9% ao mês.");
  const linha = {
    nome,
    tipo: d.tipo.trim(),
    taxa_mensal: String(taxa),
    observacao: d.observacao.trim(),
    // Sem informar, a edição mantém a finalidade gravada.
    ...(d.finalidade && { finalidade: finalidadeDe(d.finalidade) }),
  };
  return investimentoDe(
    id ? await planilha.atualizar(ABA_INVESTIMENTOS, id, linha) : await planilha.adicionar(ABA_INVESTIMENTOS, linha),
  );
}

/** Quanto está guardado para o casamento (cobertura) e quanto ainda está a decidir. */
export function guardadoPorFinalidade(investimentos: Investimento[], movimentos: MovimentoInvestimento[]) {
  const soma = (f: Finalidade) =>
    investimentos
      .filter((i) => i.finalidade === f)
      .reduce((t, i) => t + Math.round(saldoInvestimento(movimentos.filter((m) => m.investimentoId === i.id)) * 100), 0) / 100;
  return { casamento: soma("casamento"), aDecidir: soma("a_decidir") };
}

export async function excluirInvestimento(planilha: AcessoPlanilha, id: string): Promise<void> {
  const movs = (await listarMovimentos(planilha)).filter((m) => m.investimentoId === id);
  for (const m of movs) await planilha.excluir(ABA_MOVIMENTOS_INVESTIMENTO, m.id);
  await planilha.excluir(ABA_INVESTIMENTOS, id);
}

export type DadosMovimento = Omit<MovimentoInvestimento, "id">;

export async function adicionarMovimento(planilha: AcessoPlanilha, d: DadosMovimento): Promise<MovimentoInvestimento> {
  if (!dataValida(d.data)) throw new Error("Informe a data.");
  const valor = d.tipo === "saldo" ? Math.round(Math.max(0, d.valor) * 100) / 100 : exigirValor(d.valor);
  if (!(await listarInvestimentos(planilha)).some((i) => i.id === d.investimentoId)) {
    throw new Error("Investimento não encontrado.");
  }
  return movimentoDe(
    await planilha.adicionar(ABA_MOVIMENTOS_INVESTIMENTO, {
      investimento_id: d.investimentoId,
      data: d.data,
      tipo: d.tipo,
      valor: valorParaPlanilha(valor),
      observacao: d.observacao.trim(),
    }),
  );
}

export async function excluirMovimento(planilha: AcessoPlanilha, id: string): Promise<void> {
  await planilha.excluir(ABA_MOVIMENTOS_INVESTIMENTO, id);
}

// ---------- configuração (saldo inicial) ----------

export async function lerConfigCasal(planilha: AcessoPlanilha): Promise<ConfigCasal> {
  const linhas = await planilha.listar(ABA_CONFIG_CASAL);
  const valor = (chave: string) => linhas.find((l) => l.chave === chave)?.valor ?? "";
  return { saldoInicial: numero(valor("saldo_inicial")), dataInicial: valor("data_inicial") };
}

export async function salvarConfigCasal(planilha: AcessoPlanilha, c: ConfigCasal): Promise<void> {
  if (!dataValida(c.dataInicial)) throw new Error("Informe a data do saldo inicial.");
  if (!Number.isFinite(c.saldoInicial)) throw new Error("Saldo inicial inválido.");
  const linhas = await planilha.listar(ABA_CONFIG_CASAL);
  const gravar = async (chave: string, valor: string) => {
    const existente = linhas.find((l) => l.chave === chave);
    if (existente) await planilha.atualizar(ABA_CONFIG_CASAL, existente.id, { valor });
    else await planilha.adicionar(ABA_CONFIG_CASAL, { chave, valor });
  };
  await gravar("saldo_inicial", valorParaPlanilha(c.saldoInicial));
  await gravar("data_inicial", c.dataInicial);
}

// ---------- teto do casamento (Orçamento do Financeiro Casamento) ----------

/** Teto global de gastos com o casamento, em reais (0 = não definido). */
export async function lerTetoCasamento(planilha: AcessoPlanilha): Promise<number> {
  const linha = (await planilha.listar(ABA_CONFIG_CASAL)).find((l) => l.chave === "teto_casamento");
  try {
    return Math.max(0, numero(linha?.valor ?? ""));
  } catch {
    return 0; // valor estranho digitado na planilha: sem teto
  }
}

export async function salvarTetoCasamento(planilha: AcessoPlanilha, teto: number): Promise<void> {
  if (!Number.isFinite(teto) || teto < 0) throw new Error("Informe um teto de zero para cima.");
  const valor = valorParaPlanilha(Math.round(teto * 100) / 100);
  const existente = (await planilha.listar(ABA_CONFIG_CASAL)).find((l) => l.chave === "teto_casamento");
  if (existente) await planilha.atualizar(ABA_CONFIG_CASAL, existente.id, { valor });
  else await planilha.adicionar(ABA_CONFIG_CASAL, { chave: "teto_casamento", valor });
}

// ---------- ciclo de investimento (reserva mínima e marco) ----------

export interface AjustesCiclo {
  /** Quanto deixar na conta, no mínimo, até a próxima entrada (padrão 0). */
  reservaMinima: number;
  /** Conta fixa de entrada que marca o ciclo (ex.: salário). Vazio = qualquer entrada fixa. */
  marcoId: string;
}

export async function lerAjustesCiclo(planilha: AcessoPlanilha): Promise<AjustesCiclo> {
  const linhas = await planilha.listar(ABA_CONFIG_CASAL);
  const valor = (chave: string) => linhas.find((l) => l.chave === chave)?.valor ?? "";
  let reserva = 0;
  try {
    reserva = Math.max(0, numero(valor("reserva_minima")));
  } catch {
    reserva = 0; // valor estranho digitado na planilha: começa do zero
  }
  return { reservaMinima: reserva, marcoId: valor("marco_ciclo") };
}

export async function salvarAjustesCiclo(planilha: AcessoPlanilha, a: AjustesCiclo): Promise<void> {
  if (!Number.isFinite(a.reservaMinima) || a.reservaMinima < 0) throw new Error("Informe uma reserva de zero para cima.");
  if (a.marcoId) {
    const fixo = (await listarContasFixas(planilha)).find((f) => f.id === a.marcoId);
    if (!fixo || fixo.tipo !== "entrada") throw new Error("Escolha uma conta fixa de entrada.");
  }
  const linhas = await planilha.listar(ABA_CONFIG_CASAL);
  const gravar = async (chave: string, valor: string) => {
    const existente = linhas.find((l) => l.chave === chave);
    if (existente) await planilha.atualizar(ABA_CONFIG_CASAL, existente.id, { valor });
    else await planilha.adicionar(ABA_CONFIG_CASAL, { chave, valor });
  };
  await gravar("reserva_minima", valorParaPlanilha(Math.round(a.reservaMinima * 100) / 100));
  await gravar("marco_ciclo", a.marcoId);
}

// ---------- tudo junto, para o cálculo ----------

export interface DadosCasal {
  config: ConfigCasal;
  categorias: Categoria[];
  lancamentos: LancamentoCasal[];
  fixos: ContaFixa[];
  investimentos: Investimento[];
  movimentos: MovimentoInvestimento[];
  ajustesCiclo: AjustesCiclo;
}

export async function carregarCasal(planilha: AcessoPlanilha): Promise<DadosCasal> {
  const [config, categorias, lancamentos, fixos, investimentos, movimentos, ajustesCiclo] = await Promise.all([
    lerConfigCasal(planilha),
    listarCategorias(planilha),
    listarLancamentosCasal(planilha),
    listarContasFixas(planilha),
    listarInvestimentos(planilha),
    listarMovimentos(planilha),
    lerAjustesCiclo(planilha),
  ]);
  return { config, categorias, lancamentos, fixos, investimentos, movimentos, ajustesCiclo };
}

/** Dados prontos para o cálculo, de `dataInicial` até `meses` meses depois do mês de hoje. */
export function paraCalculo(dados: DadosCasal, hoje: string, mesesAFrente = 12): DadosCalculo {
  const ultimoMes = somarMeses(hoje.slice(0, 7), mesesAFrente);
  const ate = somarDias(`${somarMeses(ultimoMes, 1)}-01`, -1);
  return {
    saldoInicial: dados.config.saldoInicial,
    dataInicial: dados.config.dataInicial || hoje,
    categorias: dados.categorias,
    lancamentos: dados.lancamentos,
    fixos: dados.fixos,
    movimentos: dados.movimentos,
    hoje,
    ate,
  };
}

/** Dados do ciclo de investimento (projeção de hoje em diante, sem nenhum plano simulado). */
export function dadosDoCiclo(dados: DadosCasal, hoje: string): DadosCiclo {
  const dias = dados.config.dataInicial ? calcularDias(paraCalculo(dados, hoje, 13)).dias : [];
  return {
    dias: dias.filter((d) => d.data >= hoje).map((d) => ({ data: d.data, saldo: d.saldo })),
    fixos: dados.fixos,
    lancamentos: dados.lancamentos.filter((l) => l.fixoId).map((l) => ({ fixoId: l.fixoId, data: l.data })),
    movimentos: dados.movimentos.map((m) => ({ data: m.data, tipo: m.tipo, valor: m.valor })),
    reserva: dados.ajustesCiclo.reservaMinima,
    marcoId: dados.ajustesCiclo.marcoId,
  };
}

/** O ciclo que começa em `quando` (padrão: hoje), com a reserva e o marco salvos. */
export function cicloDeHoje(dados: DadosCasal, hoje: string, quando = hoje): ResultadoCiclo {
  return analisarCiclo({ ...dadosDoCiclo(dados, hoje), hoje: quando < hoje ? hoje : quando });
}
