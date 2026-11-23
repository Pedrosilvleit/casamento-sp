import type { AcessoPlanilha, DefinicaoAba, Registro } from "@/lib/planilha/tipos";
import { ABA_CONVIDADOS, ehReservado, listarConvidados, type Convidado } from "./convidados";

export const ABA_FAMILIAS: DefinicaoAba = {
  nome: "Famílias",
  colunas: ["id", "nome", "lado", "observacao"],
};

export type Lado = "sophia" | "pedro" | "ambos";

/** Valor do campo família, na ficha do convidado, que cria uma família nova junto com ele. */
export const NOVA_FAMILIA = "__nova__";

export const ROTULO_LADO: Record<Lado, string> = {
  sophia: "Lado da Sophia",
  pedro: "Lado do Pedro",
  ambos: "Dos dois",
};

export interface Familia {
  id: string;
  nome: string;
  lado: Lado;
  observacao: string;
}

export type DadosFamilia = Omit<Familia, "id">;

function deRegistro(r: Registro): Familia {
  return {
    id: r.id,
    nome: r.nome.trim(),
    lado: r.lado === "sophia" || r.lado === "pedro" ? r.lado : "ambos",
    observacao: r.observacao,
  };
}

export function validarFamilia(d: DadosFamilia): DadosFamilia {
  const nome = d.nome.replace(/\s+/g, " ").trim();
  if (!nome) throw new Error("Informe o nome da família.");
  if (!["sophia", "pedro", "ambos"].includes(d.lado)) throw new Error("Lado inválido.");
  return { nome, lado: d.lado, observacao: d.observacao.trim() };
}

export async function listarFamilias(planilha: AcessoPlanilha): Promise<Familia[]> {
  return (await planilha.listar(ABA_FAMILIAS))
    .map(deRegistro)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export async function adicionarFamilia(planilha: AcessoPlanilha, dados: DadosFamilia): Promise<Familia> {
  return deRegistro(await planilha.adicionar(ABA_FAMILIAS, { ...validarFamilia(dados) }));
}

export async function editarFamilia(
  planilha: AcessoPlanilha,
  id: string,
  dados: DadosFamilia,
): Promise<Familia> {
  return deRegistro(await planilha.atualizar(ABA_FAMILIAS, id, { ...validarFamilia(dados) }));
}

/** Exclui a família; os convidados dela ficam sem família (não são apagados). */
export async function excluirFamilia(planilha: AcessoPlanilha, id: string): Promise<void> {
  const membros = (await listarConvidados(planilha)).filter((c) => c.familiaId === id);
  await planilha.atualizarVarios(
    ABA_CONVIDADOS,
    membros.map((c) => ({ id: c.id, dados: { familia_id: "" } })),
  );
  await planilha.excluir(ABA_FAMILIAS, id);
}

export interface ResumoFamilia {
  familia: Familia;
  membros: Convidado[];
  confirmados: number;
  pendentes: number;
  naoVao: number;
}

export function resumirFamilia(familia: Familia, convidados: Convidado[]): ResumoFamilia {
  const membros = convidados
    .filter((c) => c.familiaId === familia.id)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return {
    familia,
    membros,
    confirmados: membros.filter((c) => c.presenca === "confirmado").length,
    pendentes: membros.filter((c) => c.presenca === "pendente").length,
    naoVao: membros.filter((c) => c.presenca === "nao_vai").length,
  };
}

/**
 * Coloca várias pessoas de uma vez numa família (quem estava em outra família sai dela).
 * Vagas reservadas não entram, e quem já é da família é ignorado. Devolve os nomes de quem entrou.
 */
export async function adicionarNaFamilia(
  planilha: AcessoPlanilha,
  familiaId: string,
  convidadoIds: string[],
): Promise<string[]> {
  const familia = (await listarFamilias(planilha)).find((f) => f.id === familiaId);
  if (!familia) throw new Error("Família não encontrada.");
  const ids = new Set(convidadoIds);
  if (ids.size === 0) throw new Error("Escolha pelo menos uma pessoa.");
  const lista = await listarConvidados(planilha);
  const escolhidos = lista.filter((c) => ids.has(c.id));
  if (escolhidos.length !== ids.size) throw new Error("Alguém da seleção não está mais na lista. Abra de novo e escolha outra vez.");
  if (escolhidos.some(ehReservado)) throw new Error("Vagas reservadas não entram em famílias por aqui.");
  const entram = escolhidos.filter((c) => c.familiaId !== familiaId);
  if (entram.length > 0) {
    await planilha.atualizarVarios(
      ABA_CONVIDADOS,
      entram.map((c) => ({ id: c.id, dados: { familia_id: familiaId } })),
    );
  }
  return entram.map((c) => c.nome);
}
