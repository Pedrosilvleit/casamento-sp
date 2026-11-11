import type { AcessoPlanilha, DefinicaoAba, Registro } from "@/lib/planilha/tipos";

export const ABA_CORTEJO: DefinicaoAba = {
  // Não pode ser "Cortejo": o Google não deixa repetir nome de aba mudando só maiúsculas,
  // e a planilha já tem a aba antiga "cortejo".
  nome: "Ordem do cortejo",
  colunas: ["id", "bloco", "ordem", "pessoa_1", "pessoa_2", "observacao"],
};

export interface Par {
  id: string;
  bloco: string;
  /** Ordem global de entrada (1, 2, 3…). */
  ordem: number;
  pessoa1: string;
  /** Pode ficar vazia (ex.: daminha sozinha). */
  pessoa2: string;
  observacao: string;
}

export type DadosPar = Omit<Par, "id" | "ordem">;

export interface Bloco {
  nome: string;
  pares: Par[];
}

function deRegistro(r: Registro): Par {
  const ordem = Number(r.ordem);
  return {
    id: r.id,
    bloco: r.bloco.trim(),
    ordem: Number.isFinite(ordem) ? ordem : Number.MAX_SAFE_INTEGER,
    pessoa1: r.pessoa_1,
    pessoa2: r.pessoa_2,
    observacao: r.observacao,
  };
}

const limpar = (s: string) => s.replace(/\s+/g, " ").trim();

export function validarPar(d: DadosPar): DadosPar {
  const bloco = limpar(d.bloco);
  const pessoa1 = limpar(d.pessoa1);
  if (!bloco) throw new Error("Informe o bloco (ex.: Padrinhos).");
  if (!pessoa1) throw new Error("Informe pelo menos a primeira pessoa.");
  return { bloco, pessoa1, pessoa2: limpar(d.pessoa2), observacao: d.observacao.trim() };
}

/** Ordena pela ordem de entrada (empate: mantém a ordem das linhas). */
export function ordenar(pares: Par[]): Par[] {
  return pares.map((p, i) => ({ p, i })).sort((a, b) => a.p.ordem - b.p.ordem || a.i - b.i).map(({ p }) => p);
}

/** Agrupa os pares por bloco, na ordem em que cada bloco aparece no cortejo. */
export function agruparPorBloco(pares: Par[]): Bloco[] {
  const blocos: Bloco[] = [];
  for (const par of ordenar(pares)) {
    const bloco = blocos.find((b) => b.nome === par.bloco);
    if (bloco) bloco.pares.push(par);
    else blocos.push({ nome: par.bloco, pares: [par] });
  }
  return blocos;
}

/**
 * Lista final na ordem de entrada: blocos na ordem em que aparecem, pares dentro do bloco.
 * Usada para renumerar depois de qualquer mudança de posição.
 */
function sequencia(blocos: Bloco[]): Par[] {
  return blocos.flatMap((b) => b.pares);
}

/** Grava 1, 2, 3… só nas linhas cuja ordem mudou. */
async function renumerar(planilha: AcessoPlanilha, emOrdem: Par[]): Promise<void> {
  const alteracoes = emOrdem
    .map((par, i) => ({ par, ordem: i + 1 }))
    .filter(({ par, ordem }) => par.ordem !== ordem)
    .map(({ par, ordem }) => ({ id: par.id, dados: { ordem: String(ordem) } }));
  await planilha.atualizarVarios(ABA_CORTEJO, alteracoes);
}

export async function listarPares(planilha: AcessoPlanilha): Promise<Par[]> {
  return ordenar((await planilha.listar(ABA_CORTEJO)).map(deRegistro));
}

export async function listarBlocos(planilha: AcessoPlanilha): Promise<Bloco[]> {
  return agruparPorBloco(await listarPares(planilha));
}

function paraDados(d: DadosPar): Record<string, string> {
  return { bloco: d.bloco, pessoa_1: d.pessoa1, pessoa_2: d.pessoa2, observacao: d.observacao };
}

/** Coloca o par no fim do bloco (ou cria o bloco no fim do cortejo) e renumera. */
function posicionarNoFimDoBloco(blocos: Bloco[], par: Par): Bloco[] {
  const semOPar = blocos
    .map((b) => ({ ...b, pares: b.pares.filter((p) => p.id !== par.id) }))
    .filter((b) => b.pares.length > 0 || b.nome === par.bloco);
  const destino = semOPar.find((b) => b.nome === par.bloco);
  if (destino) destino.pares.push(par);
  else semOPar.push({ nome: par.bloco, pares: [par] });
  return semOPar;
}

export async function adicionarPar(planilha: AcessoPlanilha, dados: DadosPar): Promise<Par> {
  const limpo = validarPar(dados);
  const blocos = await listarBlocos(planilha);
  const novo = deRegistro(
    await planilha.adicionar(ABA_CORTEJO, { ...paraDados(limpo), ordem: String(Number.MAX_SAFE_INTEGER) }),
  );
  await renumerar(planilha, sequencia(posicionarNoFimDoBloco(blocos, novo)));
  return (await listarPares(planilha)).find((p) => p.id === novo.id)!;
}

/** Edita o par; se mudou de bloco, vai para o fim do novo bloco. */
export async function editarPar(planilha: AcessoPlanilha, id: string, dados: DadosPar): Promise<void> {
  const limpo = validarPar(dados);
  const blocos = await listarBlocos(planilha);
  const atual = blocos.flatMap((b) => b.pares).find((p) => p.id === id);
  if (!atual) throw new Error("Par não encontrado.");
  await planilha.atualizar(ABA_CORTEJO, id, paraDados(limpo));
  if (atual.bloco !== limpo.bloco) {
    await renumerar(planilha, sequencia(posicionarNoFimDoBloco(blocos, { ...atual, ...limpo })));
  }
}

export async function excluirPar(planilha: AcessoPlanilha, id: string): Promise<void> {
  await planilha.excluir(ABA_CORTEJO, id);
}

/** Troca o par de lugar com o vizinho do mesmo bloco. No limite do bloco, não faz nada. */
export async function moverPar(
  planilha: AcessoPlanilha,
  id: string,
  direcao: "cima" | "baixo",
): Promise<void> {
  const blocos = await listarBlocos(planilha);
  const bloco = blocos.find((b) => b.pares.some((p) => p.id === id));
  if (!bloco) throw new Error("Par não encontrado.");
  const i = bloco.pares.findIndex((p) => p.id === id);
  const j = direcao === "cima" ? i - 1 : i + 1;
  if (j < 0 || j >= bloco.pares.length) return;
  [bloco.pares[i], bloco.pares[j]] = [bloco.pares[j], bloco.pares[i]];
  await renumerar(planilha, sequencia(blocos));
}
