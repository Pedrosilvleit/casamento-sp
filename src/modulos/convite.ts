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
/** Na busca por família, mostra até esta quantidade de famílias (sobrenomes comuns, como Silva). */
export const MAXIMO_FAMILIAS = 12;

export type Resposta = "confirmado" | "nao_vai";

/**
 * Como o convidado procura:
 * - "nome": acha a pessoa e responde só por ela;
 * - "familia": acha a família pelo nome dela e responde por todos.
 */
export type ModoBusca = "nome" | "familia";

/**
 * Um resultado da busca. Na busca por nome, é a pessoa (nomes = só ela); na busca por família,
 * é a família inteira (ou quem não tem família e combinou pelo nome).
 */
export interface ConviteEncontrado {
  /** Id do convidado que abre o convite. */
  id: string;
  /** Nome da família, ou vazio quando a pessoa está sozinha. */
  familia: string;
  /** Na busca por nome, só a pessoa; na busca por família, todos do convite. */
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
  /** A pessoa responde só por ela, mesmo tendo família (busca por nome). */
  individual: boolean;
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

/** "família souza" → "souza": a palavra "família" não ajuda a achar ninguém. */
function semPalavraFamilia(busca: string): string {
  return normalizarTexto(busca)
    .split(" ")
    .filter((p) => p && !"familia".startsWith(p))
    .join(" ");
}

/**
 * Busca por nome: devolve as pessoas, uma por uma (cada uma responde só por ela).
 * Busca por família: devolve só as famílias cujo nome combina, com todos os membros (até
 * MAXIMO_FAMILIAS). Quem não tem família é achado na busca por nome.
 */
export function buscarConvites(
  lista: Convidado[],
  familias: { id: string; nome: string }[],
  busca: string,
  modo: ModoBusca,
): ResultadoBusca {
  const termo = modo === "familia" ? semPalavraFamilia(busca) : normalizarTexto(busca);
  if (termo.replace(/ /g, "").length < BUSCA_MINIMA) return { tipo: "curta" };
  const visiveis = lista.filter(aparece);
  const nomeDaFamilia = (id: string) => familias.find((f) => f.id === id)?.nome ?? "";

  let convites: ConviteEncontrado[];
  if (modo === "nome") {
    convites = visiveis
      .filter((c) => nomeCombina(c.nome, termo))
      .sort(porNome)
      .map((c) => ({ id: c.id, familia: c.familiaId ? nomeDaFamilia(c.familiaId) : "", nomes: [c.nome] }));
  } else {
    const daFamilia = familias
      .filter((f) => nomeCombina(f.nome, termo))
      .map((f) => ({ familia: f.nome, membros: visiveis.filter((c) => c.familiaId === f.id).sort(porNome) }))
      .filter((f) => f.membros.length > 0)
      .map((f) => ({ id: f.membros[0].id, familia: f.familia, nomes: f.membros.map((m) => m.nome) }));
    // Só famílias: quem não tem família aparece na busca por nome.
    convites = daFamilia.sort((a, b) => a.familia.localeCompare(b.familia, "pt-BR"));
  }
  if (convites.length === 0) return { tipo: "nenhum" };
  if (convites.length > (modo === "familia" ? MAXIMO_FAMILIAS : MAXIMO_RESULTADOS)) return { tipo: "muitos" };
  return { tipo: "achou", convites };
}

export async function buscarNoConvite(
  planilha: AcessoPlanilha,
  busca: string,
  modo: ModoBusca,
): Promise<ResultadoBusca> {
  const [lista, familias] = await Promise.all([listarConvidados(planilha), listarFamilias(planilha)]);
  return buscarConvites(lista, familias, busca, modo);
}

function paraMembro(c: Convidado): MembroConvite {
  return { id: c.id, nome: c.nome, tipo: c.tipo, presenca: c.presenca, dataResposta: c.dataResposta };
}

/**
 * O convidado e quem é da mesma família; com `individual`, só ele (a família vem só pelo nome).
 * `null` se o id não existe ou não aparece no site.
 */
export async function abrirConvite(
  planilha: AcessoPlanilha,
  convidadoId: string,
  individual = false,
): Promise<GrupoConvite | null> {
  const lista = await listarConvidados(planilha);
  const eu = lista.find((c) => c.id === convidadoId && aparece(c));
  if (!eu) return null;
  if (!eu.familiaId) return { familia: "", membros: [paraMembro(eu)], individual: false };
  const familia = (await listarFamilias(planilha)).find((f) => f.id === eu.familiaId)?.nome ?? "";
  if (individual) return { familia, membros: [paraMembro(eu)], individual: true };
  const outros = lista
    .filter((c) => c.id !== eu.id && c.familiaId === eu.familiaId && aparece(c))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return { familia, membros: [eu, ...outros].map(paraMembro), individual: false };
}

export interface ResumoResposta {
  vao: number;
  naoVao: number;
  /** Nome de quem respondeu (o convidado buscado). */
  quem: string;
}

/**
 * Grava a resposta do grupo (ou só do convidado, com `individual`). Só aceita quem é do grupo,
 * e todos precisam ter resposta ("vou" ou "não vou"). A data da resposta é hoje.
 */
export async function responderConvite(
  planilha: AcessoPlanilha,
  convidadoId: string,
  respostas: Record<string, Resposta>,
  hoje: string,
  individual = false,
): Promise<ResumoResposta> {
  const grupo = await abrirConvite(planilha, convidadoId, individual);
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

/**
 * Id que abre o convite da família pelo link pessoal (/convite?c=…): o primeiro membro, em ordem
 * alfabética, que aparece no site (sem vagas reservadas e sem fornecedores). `null` se ninguém aparece.
 */
export function conviteDaFamilia(lista: Convidado[], familiaId: string): string | null {
  const membros = lista.filter((c) => c.familiaId === familiaId && aparece(c)).sort(porNome);
  return membros[0]?.id ?? null;
}

/** Link pessoal do convite: abre o envelope "Para Família X" e já mostra a família para responder. */
export function linkDoConvite(origem: string, convidadoId: string): string {
  return `${origem.replace(/\/$/, "")}/convite?c=${encodeURIComponent(convidadoId)}`;
}

/** Mensagem pronta para mandar o link pelo WhatsApp (dá para editar antes de enviar). */
export function mensagemDoConvite(familia: string, link: string): string {
  return [
    `Olá, ${familia}!`,
    "Com muita alegria, convidamos vocês para o nosso casamento.",
    `Abram o convite e confirmem a presença por aqui: ${link}`,
    "",
    "Com carinho,",
    "Pedro & Sophia",
  ].join("\n");
}

export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome;
}
