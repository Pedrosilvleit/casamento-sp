import { lerValor, normalizarTexto, valorParaPlanilha } from "@/lib/formato";
import type { AcessoPlanilha, DadosRegistro, DefinicaoAba } from "@/lib/planilha/tipos";
import { ABA_CONVIDADOS } from "./convidados";
import { ABA_CORTEJO } from "./cortejo";
import { ABA_CONTRATOS, ABA_PAGAMENTOS } from "./financeiro-casamento";
import { ABA_CASADOS } from "./financeiro-casados";
import { ABA_FAMILIAS } from "./familias";
import { ABA_PREFERENCIAS } from "./preferencias";

/**
 * Migração única das abas antigas ("lista de convidados", "Cópia de FINANCEIRO", "cortejo")
 * para as abas novas. As abas antigas são só lidas, nunca alteradas.
 */

export const ABAS_ANTIGAS = {
  convidados: "lista de convidados",
  financeiro: "Cópia de FINANCEIRO",
  cortejo: "cortejo",
} as const;

/** Abas que precisam estar vazias para a migração rodar. */
const ABAS_DE_DADOS: DefinicaoAba[] = [
  ABA_CONVIDADOS,
  ABA_FAMILIAS,
  ABA_CONTRATOS,
  ABA_PAGAMENTOS,
  ABA_CASADOS,
  ABA_CORTEJO,
];

/** O primeiro mês da planilha do buffet (MARÇO) é de 2026. */
const ANO_INICIO_BUFFET = 2026;

const MESES: Record<string, number> = {
  janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
  julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
};

const celula = (linhas: string[][], linha: number, coluna: number) =>
  (linhas[linha]?.[coluna] ?? "").replace(/\s+/g, " ").trim();

export class MigracaoJaFeita extends Error {
  constructor(abas: string[]) {
    super(
      `A migração já foi feita (ou alguém já cadastrou dados). Estas abas não estão vazias: ${abas.join(", ")}. ` +
        "Nada foi alterado.",
    );
    this.name = "MigracaoJaFeita";
  }
}

// ---------- leitura das abas antigas (regras puras) ----------

export interface ConvidadoMigrado {
  nome: string;
  tipo: "adulto" | "crianca";
}

/** Coluna A → adultos; colunas E e F → crianças até 10 anos. Ignora cabeçalho, vazios e H–J. */
export function lerConvidadosAntigos(linhas: string[][]): ConvidadoMigrado[] {
  const adultos: ConvidadoMigrado[] = [];
  const criancas: ConvidadoMigrado[] = [];
  linhas.forEach((_, i) => {
    const a = celula(linhas, i, 0);
    if (a && !(i === 0 && normalizarTexto(a) === "convidados")) adultos.push({ nome: a, tipo: "adulto" });
    for (const coluna of [4, 5]) {
      const nome = celula(linhas, i, coluna);
      if (nome) criancas.push({ nome, tipo: "crianca" });
    }
  });
  return [...adultos, ...criancas];
}

export interface PagamentoMigrado {
  data: string;
  tipo: "entrada" | "parcela";
  valor: number;
}

/**
 * Bloco do buffet na "Cópia de FINANCEIRO": linhas com nome de mês na coluna A logo abaixo
 * do cabeçalho "MÊS", valor na coluna B (o ano avança quando o mês volta a janeiro).
 * A entrada está na linha "Entrada:". Valores zerados são ignorados. Todos no dia 1 do mês.
 */
export function lerPagamentosBuffet(linhas: string[][]): PagamentoMigrado[] {
  const pagamentos: PagamentoMigrado[] = [];
  const cabecalho = linhas.findIndex((_, i) => normalizarTexto(celula(linhas, i, 0)) === "mes");
  if (cabecalho === -1) throw new Error('Não encontrei o cabeçalho "MÊS" na Cópia de FINANCEIRO.');

  let ano = ANO_INICIO_BUFFET;
  let mesAnterior = 0;
  let primeiroMes = "";
  for (let i = cabecalho + 1; i < linhas.length; i++) {
    const texto = normalizarTexto(celula(linhas, i, 0));
    if (!texto) {
      if (mesAnterior) break; // fim do bloco de meses
      continue;
    }
    const mes = MESES[texto];
    if (!mes) continue; // ex.: a linha com o valor total (44200)
    if (mes <= mesAnterior) ano += 1;
    mesAnterior = mes;
    const data = `${ano}-${String(mes).padStart(2, "0")}-01`;
    primeiroMes ||= data;
    const valor = lerValor(celula(linhas, i, 1));
    if (valor > 0) pagamentos.push({ data, tipo: "parcela", valor });
  }

  const linhaEntrada = linhas.findIndex((_, i) => normalizarTexto(celula(linhas, i, 0)).startsWith("entrada"));
  if (linhaEntrada !== -1) {
    const valor = lerValor(celula(linhas, linhaEntrada, 1));
    if (valor > 0) pagamentos.unshift({ data: primeiroMes, tipo: "entrada", valor });
  }
  return pagamentos;
}

/** Storymaker (R$600, quitado): maio R$60 + junho a novembro de 2026, R$90 por mês. */
export function pagamentosStorymaker(): PagamentoMigrado[] {
  return [
    { data: "2026-05-01", tipo: "parcela", valor: 60 },
    ...["06", "07", "08", "09", "10", "11"].map((mes) => ({
      data: `2026-${mes}-01`,
      tipo: "parcela" as const,
      valor: 90,
    })),
  ];
}

export interface ParMigrado {
  bloco: string;
  pessoa1: string;
  pessoa2: string;
  observacao: string;
}

const TITULOS_DE_BLOCO = new Set(["avos", "padrinhos", "demoiselle", "pais", "daminha"]);

/**
 * Aba "cortejo" (colunas B, C, D). Antes do primeiro título o bloco é "Pais".
 * Linhas com um título conhecido abrem um bloco. Um par com uma só pessoa vira "Daminha".
 * O par da Noiva abre o bloco "Noiva"; os pares depois dele vão para "Pajens e daminhas".
 * A coluna D vira a observação do par da mesma linha.
 */
export function lerCortejoAntigo(linhas: string[][]): ParMigrado[] {
  const pares: ParMigrado[] = [];
  let bloco = "Pais";
  let depoisDaNoiva = false;

  linhas.forEach((_, i) => {
    const b = celula(linhas, i, 1);
    const c = celula(linhas, i, 2);
    const d = celula(linhas, i, 3);
    if (!b && !c) return;

    if (b && !c && !d && TITULOS_DE_BLOCO.has(normalizarTexto(b))) {
      bloco = b;
      return;
    }

    let blocoDoPar = bloco;
    if (normalizarTexto(b) === "noiva") {
      blocoDoPar = "Noiva";
      depoisDaNoiva = true;
    } else if (depoisDaNoiva) {
      blocoDoPar = "Pajens e daminhas";
    } else if (!c) {
      blocoDoPar = "Daminha";
    }
    pares.push({ bloco: blocoDoPar, pessoa1: b || c, pessoa2: b ? c : "", observacao: d });
  });
  return pares;
}

/** Nomes que aparecem mais de uma vez (sem diferenciar acentos e maiúsculas). */
export function acharRepetidos(nomes: string[]): { nome: string; vezes: number }[] {
  const contagem = new Map<string, { nome: string; vezes: number }>();
  for (const nome of nomes) {
    const chave = normalizarTexto(nome);
    const atual = contagem.get(chave);
    if (atual) atual.vezes += 1;
    else contagem.set(chave, { nome, vezes: 1 });
  }
  return [...contagem.values()].filter((r) => r.vezes > 1);
}

// ---------- execução ----------

export interface RelatorioMigracao {
  adultos: number;
  criancas: number;
  /** Linhas "RESERVADO" migradas como convidados. */
  reservados: number;
  /** Nomes repetidos (fora os RESERVADO), que entraram todos. */
  repetidos: { nome: string; vezes: number }[];
  contratos: number;
  pagamentos: number;
  totalPagoBuffet: number;
  paresCortejo: number;
  blocosCortejo: string[];
  /** Partes que já estavam feitas (aba nova com dados) e foram puladas nesta vez. */
  puladas: ParteMigracao[];
}

/** A migração é feita por partes; cada parte só roda se as abas dela estiverem vazias. */
export type ParteMigracao = "convidados" | "financeiro" | "cortejo";

export const ROTULO_PARTE: Record<ParteMigracao, string> = {
  convidados: "Convidados",
  financeiro: "Financeiro (contratos e pagamentos)",
  cortejo: "Cortejo",
};

const ABAS_DA_PARTE: Record<ParteMigracao, DefinicaoAba[]> = {
  convidados: [ABA_CONVIDADOS],
  financeiro: [ABA_CONTRATOS, ABA_PAGAMENTOS],
  cortejo: [ABA_CORTEJO],
};

async function abaTemDados(planilha: AcessoPlanilha, nome: string): Promise<boolean> {
  const linhas = await planilha.lerAbaBruta(nome);
  return !!linhas && linhas.slice(1).some((linha) => linha.some((c) => c.trim() !== ""));
}

async function lerAbaAntiga(planilha: AcessoPlanilha, nome: string): Promise<string[][]> {
  const linhas = await planilha.lerAbaBruta(nome);
  if (!linhas) throw new Error(`Não encontrei a aba antiga "${nome}" na planilha.`);
  return linhas;
}

/**
 * Copia os dados das abas que o casal usa hoje para as abas do app.
 * Roda por partes (convidados, financeiro, cortejo): uma parte cujas abas já têm dados é pulada,
 * então dá para rodar de novo e completar uma migração que parou no meio, sem duplicar nada.
 * Só recusa (MigracaoJaFeita) quando todas as partes já estão feitas.
 */
export async function migrar(planilha: AcessoPlanilha): Promise<RelatorioMigracao> {
  const ocupadas: string[] = [];
  for (const aba of ABAS_DE_DADOS) if (await abaTemDados(planilha, aba.nome)) ocupadas.push(aba.nome);
  const partes = Object.keys(ABAS_DA_PARTE) as ParteMigracao[];
  const puladas = partes.filter((p) => ABAS_DA_PARTE[p].some((aba) => ocupadas.includes(aba.nome)));
  if (puladas.length === partes.length) throw new MigracaoJaFeita(ocupadas);
  const fazer = (parte: ParteMigracao) => !puladas.includes(parte);

  // Lê e interpreta tudo antes de gravar qualquer coisa.
  const convidados = lerConvidadosAntigos(await lerAbaAntiga(planilha, ABAS_ANTIGAS.convidados));
  const buffet = lerPagamentosBuffet(await lerAbaAntiga(planilha, ABAS_ANTIGAS.financeiro));
  const cortejo = lerCortejoAntigo(await lerAbaAntiga(planilha, ABAS_ANTIGAS.cortejo));
  const storymaker = pagamentosStorymaker();

  // Cria (ou confere) todas as abas novas antes de gravar: se o Google recusar alguma
  // (ex.: nome repetido), nada é gravado.
  for (const aba of [...ABAS_DE_DADOS, ABA_PREFERENCIAS]) await planilha.listar(aba);

  if (fazer("convidados")) await planilha.adicionarVarios(
    ABA_CONVIDADOS,
    convidados.map(
      (c): DadosRegistro => ({
        nome: c.nome,
        tipo: c.tipo,
        ate_10_anos: c.tipo === "crianca" ? "sim" : "nao",
        familia_id: "",
        presenca: "pendente",
        data_resposta: "",
        observacao: "",
      }),
    ),
  );

  if (fazer("financeiro")) {
    const [contratoBuffet, contratoStorymaker] = await planilha.adicionarVarios(ABA_CONTRATOS, [
      { nome: "Buffet", valor_total: valorParaPlanilha(52000), prazo: "2027-06-25", situacao: "em_aberto", observacao: "" },
      { nome: "Storymaker", valor_total: valorParaPlanilha(600), prazo: "2026-11-30", situacao: "quitado", observacao: "" },
    ]);

    const paraPagamento = (contratoId: string) => (p: PagamentoMigrado): DadosRegistro => ({
      data: p.data,
      contrato_id: contratoId,
      tipo: p.tipo,
      valor: valorParaPlanilha(p.valor),
      observacao: "",
    });
    await planilha.adicionarVarios(ABA_PAGAMENTOS, [
      ...buffet.map(paraPagamento(contratoBuffet.id)),
      ...storymaker.map(paraPagamento(contratoStorymaker.id)),
    ]);
  }

  if (fazer("cortejo")) await planilha.adicionarVarios(
    ABA_CORTEJO,
    cortejo.map((p, i) => ({
      bloco: p.bloco,
      ordem: String(i + 1),
      pessoa_1: p.pessoa1,
      pessoa_2: p.pessoa2,
      observacao: p.observacao,
    })),
  );

  const ehReservado = (nome: string) => normalizarTexto(nome) === "reservado";
  return {
    adultos: convidados.filter((c) => c.tipo === "adulto").length,
    criancas: convidados.filter((c) => c.tipo === "crianca").length,
    reservados: convidados.filter((c) => ehReservado(c.nome)).length,
    repetidos: acharRepetidos(convidados.map((c) => c.nome).filter((n) => !ehReservado(n))),
    contratos: 2,
    pagamentos: buffet.length + storymaker.length,
    totalPagoBuffet: buffet.reduce((t, p) => t + Math.round(p.valor * 100), 0) / 100,
    paresCortejo: cortejo.length,
    blocosCortejo: [...new Set(cortejo.map((p) => p.bloco))],
    puladas,
  };
}
