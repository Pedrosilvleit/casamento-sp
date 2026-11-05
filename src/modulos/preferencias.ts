import type { AcessoPlanilha, DefinicaoAba } from "@/lib/planilha/tipos";

export const ABA_PREFERENCIAS: DefinicaoAba = {
  nome: "Preferências",
  colunas: ["id", "email", "bloco", "visivel"],
};

export const BLOCOS_INICIO = ["convidados", "buffet", "financeiro_casados"] as const;
export type BlocoInicio = (typeof BLOCOS_INICIO)[number];

export const ROTULO_BLOCO: Record<BlocoInicio, string> = {
  convidados: "Convidados",
  buffet: "Buffet",
  financeiro_casados: "Financeiro Casados",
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
