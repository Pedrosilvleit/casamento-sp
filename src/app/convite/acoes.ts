"use server";

import { avisar } from "@/lib/avisos";
import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import {
  abrirConvite,
  buscarNoConvite,
  responderConvite,
  type GrupoConvite,
  type Resposta,
  type ResultadoBusca,
  type ResumoResposta,
} from "@/modulos/convite";

/*
 * Ações PÚBLICAS do site do convite: de propósito, sem exigirUsuario(). O convidado não tem login.
 * O que elas expõem é limitado pelo módulo convite: poucos nomes por busca, só o próprio grupo.
 */

/** Autor das atividades vindas do site: aparece como "Convite" nos Avisos. */
const AUTOR_SITE = "convite@site";

export async function buscarNome(busca: string): Promise<ResultadoBusca> {
  return buscarNoConvite(obterPlanilha(), String(busca).slice(0, 80));
}

export async function abrirGrupo(convidadoId: string): Promise<GrupoConvite | null> {
  return abrirConvite(obterPlanilha(), String(convidadoId));
}

export async function enviarResposta(
  convidadoId: string,
  respostas: Record<string, Resposta>,
): Promise<{ resumo: ResumoResposta } | { erro: string }> {
  try {
    const resumo = await responderConvite(obterPlanilha(), String(convidadoId), respostas, hojeIso());
    const partes = [
      resumo.vao > 0 && `${resumo.vao} ${resumo.vao === 1 ? "vai" : "vão"}`,
      resumo.naoVao > 0 && `${resumo.naoVao} não ${resumo.naoVao === 1 ? "vai" : "vão"}`,
    ].filter(Boolean);
    avisar(AUTOR_SITE, `recebeu a resposta de ${resumo.quem} (${partes.join(", ")})`, "/convidados");
    // Sem revalidatePath: ele recarregaria a página do convidado (perdendo o "obrigado"), e as telas
    // do painel já leem a planilha a cada acesso.
    return { resumo };
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Algo deu errado. Tente de novo." };
  }
}
