"use server";

import { enviarTeste } from "@/lib/avisos";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { removerInscricao, salvarInscricao, type DadosInscricao } from "@/modulos/atividades";

/** Guarda este aparelho para receber as notificações. */
export async function inscreverAcao(dados: DadosInscricao, aparelho: string): Promise<{ erro?: string }> {
  const email = await exigirUsuario();
  try {
    await salvarInscricao(obterPlanilha(), email, dados, new Date().toISOString(), aparelho);
    return {};
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Não deu para ativar." };
  }
}

export async function desinscreverAcao(endpoint: string): Promise<void> {
  await exigirUsuario();
  await removerInscricao(obterPlanilha(), endpoint);
}

export async function testeAcao(): Promise<{ erro?: string; enviadas?: number }> {
  const email = await exigirUsuario();
  try {
    const r = await enviarTeste(email);
    if (r.enviadas === 0) return { erro: "Nenhum aparelho seu está ativo. Ative as notificações primeiro." };
    return { enviadas: r.enviadas };
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Não deu para enviar." };
  }
}
