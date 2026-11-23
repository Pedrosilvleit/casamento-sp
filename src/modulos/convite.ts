import { normalizarTexto } from "@/lib/formato";
import type { AcessoPlanilha } from "@/lib/planilha/tipos";
import { ABA_CONVIDADOS, ehReservado, listarConvidados, type Convidado, type Tipo } from "./convidados";
import { listarFamilias } from "./familias";

/*
 * Convite: o site público em que o convidado acha o próprio nome e responde a presença,
 * por ele e pela família. Sem login: qualquer pessoa com o link pode buscar, então a busca
 * devolve poucos nomes e nunca mostra a lista toda.
 */

/** Menor busca aceita (letras, sem contar espaços). */
export const BUSCA_MINIMA = 3;
/** Mais nomes do que isso: pede para digitar também o sobrenome. */
export const MAXIMO_RESULTADOS = 6;

export type Resposta = "confirmado" | "nao_vai";

/** Um convite achado na busca: a família inteira (ou a pessoa sozinha), pronta para responder. */
export interface ConviteEncontrado {
  /** Id do convidado que combinou com a busca (abre o convite). */
  id: string;
  /** Nome da família, ou vazio quando a pessoa está sozinha. */
  familia: string;
  /** Todos do convite: quem combinou com a busca primeiro. */
  nomes: string[];
}

export type ResultadoBusca =
  | { tipo: "curta" }
  | { tipo: "nenhum" }
  | { tipo: "muitos" }
  | { tipo: "achou"; convites: ConviteEncontrado[] };

export interface MembroConvite {
  id: string;
  nome: string;
  tipo: Tipo;
  presenca: Convidado["presenca"];
  dataResposta: string;
}

export interface GrupoConvite {
  /** Nome da família, ou vazio quando o convidado está sozinho. */
  familia: string;
  /** Quem foi buscado vem primeiro; depois os outros da família, em ordem alfabética. */
  membros: MembroConvite[];
}

/** Só aparecem no site os convidados de verdade: sem vagas reservadas e sem fornecedores. */
function aparece(c: Convidado): boolean {
  return !ehReservado(c) && !c.fornecedor;
}

/**
 * Busca tolerante: ignora acentos e maiúsculas, e cada palavra digitada precisa ser o começo
 * de alguma palavra do nome ("ana sou" acha "Ana Clara de Souza").
 */
export function nomeCombina(nome: string, busca: string): boolean {
  const palavrasNome = normalizarTexto(nome).split(" ");
  return normalizarTexto(busca)
    .split(" ")
    .filter(Boolean)
    .every((p) => palavrasNome.some((n) => n.startsWith(p)));
}

const porNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, "pt-BR");

/**
 * Busca e devolve convites, não nomes soltos: quem combinou vem junto com a família inteira.
 * Duas pessoas da mesma família que combinam viram um convite só.
 */
export function buscarConvites(
  lista: Convidado[],
  familias: { id: string; nome: string }[],
  busca: string,
): ResultadoBusca {
  if (normalizarTexto(busca).replace(/ /g, "").length < BUSCA_MINIMA) return { tipo: "curta" };
  const visiveis = lista.filter(aparece);
  const achados = visiveis.filter((c) => nomeCombina(c.nome, busca)).sort(porNome);
  if (achados.length === 0) return { tipo: "nenhum" };

  const convites: ConviteEncontrado[] = [];
  const familiasVistas = new Set<string>();
  for (const c of achados) {
    if (!c.familiaId) {
      convites.push({ id: c.id, familia: "", nomes: [c.nome] });
      continue;
    }
    if (familiasVistas.has(c.familiaId)) continue;
    familiasVistas.add(c.familiaId);
    const outros = visiveis.filter((o) => o.familiaId === c.familiaId && o.id !== c.id).sort(porNome);
    convites.push({
      id: c.id,
      familia: familias.find((f) => f.id === c.familiaId)?.nome ?? "",
      nomes: [c.nome, ...outros.map((o) => o.nome)],
    });
  }
  if (convites.length > MAXIMO_RESULTADOS) return { tipo: "muitos" };
  return { tipo: "achou", convites };
}

export async function buscarNoConvite(planilha: AcessoPlanilha, busca: string): Promise<ResultadoBusca> {
  const [lista, familias] = await Promise.all([listarConvidados(planilha), listarFamilias(planilha)]);
  return buscarConvites(lista, familias, busca);
}

function paraMembro(c: Convidado): MembroConvite {
  return { id: c.id, nome: c.nome, tipo: c.tipo, presenca: c.presenca, dataResposta: c.dataResposta };
}

/** O convidado e quem é da mesma família. `null` se o id não existe ou não aparece no site. */
export async function abrirConvite(planilha: AcessoPlanilha, convidadoId: string): Promise<GrupoConvite | null> {
  const lista = await listarConvidados(planilha);
  const eu = lista.find((c) => c.id === convidadoId && aparece(c));
  if (!eu) return null;
  if (!eu.familiaId) return { familia: "", membros: [paraMembro(eu)] };
  const familia = (await listarFamilias(planilha)).find((f) => f.id === eu.familiaId);
  const outros = lista
    .filter((c) => c.id !== eu.id && c.familiaId === eu.familiaId && aparece(c))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return { familia: familia?.nome ?? "", membros: [eu, ...outros].map(paraMembro) };
}

export interface ResumoResposta {
  vao: number;
  naoVao: number;
  /** Nome de quem respondeu (o convidado buscado). */
  quem: string;
}

/**
 * Grava a resposta do grupo. Só aceita quem é do grupo do convidado buscado, e todos precisam
 * ter resposta ("vou" ou "não vou"). A data da resposta é hoje.
 */
export async function responderConvite(
  planilha: AcessoPlanilha,
  convidadoId: string,
  respostas: Record<string, Resposta>,
  hoje: string,
): Promise<ResumoResposta> {
  const grupo = await abrirConvite(planilha, convidadoId);
  if (!grupo) throw new Error("Não encontramos este convite. Busque seu nome de novo.");
  const ids = new Set(grupo.membros.map((m) => m.id));
  for (const id of Object.keys(respostas)) {
    if (!ids.has(id)) throw new Error("Esta resposta tem alguém que não é deste convite.");
  }
  const faltam = grupo.membros.filter((m) => respostas[m.id] !== "confirmado" && respostas[m.id] !== "nao_vai");
  if (faltam.length > 0) {
    throw new Error(
      faltam.length === 1
        ? `Falta dizer se ${primeiroNome(faltam[0].nome)} vai.`
        : `Falta responder por ${faltam.length} pessoas.`,
    );
  }
  await planilha.atualizarVarios(
    ABA_CONVIDADOS,
    grupo.membros.map((m) => ({ id: m.id, dados: { presenca: respostas[m.id], data_resposta: hoje } })),
  );
  const vao = grupo.membros.filter((m) => respostas[m.id] === "confirmado").length;
  return { vao, naoVao: grupo.membros.length - vao, quem: grupo.membros[0].nome };
}

export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome;
}
