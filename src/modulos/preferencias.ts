import type { AcessoPlanilha, DefinicaoAba } from "@/lib/planilha/tipos";

export const ABA_PREFERENCIAS: DefinicaoAba = {
  nome: "Preferências",
  colunas: ["id", "email", "bloco", "visivel"],
};

/** Widgets do Início, na ordem em que aparecem. Cada pessoa liga e desliga os seus. */
export const BLOCOS_INICIO = [
  "contagem",
  "agenda_semana",
  "convidados_numeros",
  "convidados_vagas",
  "convidados_respostas",
  "convidados_familias",
  "financeiro_contratos",
  "financeiro_pagamentos",
  "casal_hoje",
  "casal_projecao",
  "casal_categorias",
  "casal_investimentos",
  "avisos",
] as const;
export type BlocoInicio = (typeof BLOCOS_INICIO)[number];

export const ROTULO_BLOCO: Record<BlocoInicio, string> = {
  contagem: "Contagem para o casamento",
  agenda_semana: "Agenda da semana",
  convidados_numeros: "Convidados em números",
  convidados_vagas: "Vagas do buffet",
  convidados_respostas: "Respostas dos convidados",
  convidados_familias: "Convidados por família",
  financeiro_contratos: "Contratos: pago e falta",
  financeiro_pagamentos: "Pagamentos por mês",
  casal_hoje: "Casal hoje",
  casal_projecao: "Saldo projetado",
  casal_categorias: "Gastos do mês por categoria",
  casal_investimentos: "Investimentos",
  avisos: "Últimos avisos",
};

/** Grupo de cada widget (para organizar a lista de personalização). */
export const GRUPO_BLOCO: Record<BlocoInicio, "Casamento" | "Agenda" | "Convidados" | "Financeiro do casamento" | "Lançamentos Casal"> = {
  contagem: "Casamento",
  agenda_semana: "Agenda",
  avisos: "Casamento",
  convidados_numeros: "Convidados",
  convidados_vagas: "Convidados",
  convidados_respostas: "Convidados",
  convidados_familias: "Convidados",
  financeiro_contratos: "Financeiro do casamento",
  financeiro_pagamentos: "Financeiro do casamento",
  casal_hoje: "Lançamentos Casal",
  casal_projecao: "Lançamentos Casal",
  casal_categorias: "Lançamentos Casal",
  casal_investimentos: "Lançamentos Casal",
};

export type Visibilidade = Record<BlocoInicio, boolean>;

const normalizarEmail = (email: string) => email.trim().toLowerCase();

/** Blocos visíveis para essa pessoa. Sem preferência salva, o bloco aparece. */
export async function lerVisibilidade(planilha: AcessoPlanilha, email: string): Promise<Visibilidade> {
  const minhas = (await planilha.listar(ABA_PREFERENCIAS)).filter(
    (r) => normalizarEmail(r.email) === normalizarEmail(email),
  );
  return Object.fromEntries(
    BLOCOS_INICIO.map((bloco) => {
      const salva = minhas.find((r) => r.bloco === bloco);
      return [bloco, salva ? salva.visivel !== "nao" : true];
    }),
  ) as Visibilidade;
}

/** Salva se o bloco aparece para essa pessoa (cria ou atualiza a linha). */
export async function definirVisibilidade(
  planilha: AcessoPlanilha,
  email: string,
  bloco: BlocoInicio,
  visivel: boolean,
): Promise<void> {
  if (!BLOCOS_INICIO.includes(bloco)) throw new Error("Bloco inválido.");
  const existente = (await planilha.listar(ABA_PREFERENCIAS)).find(
    (r) => normalizarEmail(r.email) === normalizarEmail(email) && r.bloco === bloco,
  );
  const valor = visivel ? "sim" : "nao";
  if (existente) await planilha.atualizar(ABA_PREFERENCIAS, existente.id, { visivel: valor });
  else await planilha.adicionar(ABA_PREFERENCIAS, { email: normalizarEmail(email), bloco, visivel: valor });
}

// ---------- ordem dos widgets (por aparelho) ----------

/** Cookie com a ordem dos widgets: fica no navegador, então cada aparelho tem a sua. */
export const COOKIE_ORDEM_INICIO = "ordem_inicio";

/**
 * Ordem salva ("agenda_semana,contagem,…") → todos os blocos na ordem do aparelho.
 * Ids desconhecidos são ignorados. Um widget novo (que ainda não estava na ordem salva)
 * entra na posição padrão dele, para não ir parar no fim sem ninguém ver.
 */
export function ordenarBlocos(salvo: string | undefined): BlocoInicio[] {
  const lidos = (salvo ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter((t): t is BlocoInicio => (BLOCOS_INICIO as readonly string[]).includes(t));
  const ordem = [...new Set(lidos)];
  BLOCOS_INICIO.forEach((bloco, posicaoPadrao) => {
    if (!ordem.includes(bloco)) ordem.splice(Math.min(posicaoPadrao, ordem.length), 0, bloco);
  });
  return ordem;
}

/** Tamanho da contagem regressiva (também por aparelho). */
export const COOKIE_TAMANHO_CONTAGEM = "tamanho_contagem";
export type TamanhoContagem = "grande" | "compacta";

/** Contagem em "dias" (255 dias) ou em "meses" (8 meses, 13 dias, horas…), também por aparelho. */
export const COOKIE_MODO_CONTAGEM = "modo_contagem";
export type ModoContagem = "dias" | "meses";
