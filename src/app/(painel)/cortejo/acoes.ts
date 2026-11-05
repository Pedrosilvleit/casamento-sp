"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tentar, texto, type EstadoAcao } from "@/lib/acao";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { adicionarPar, editarPar, excluirPar, moverPar, type DadosPar } from "@/modulos/cortejo";

function lerFormulario(dados: FormData): DadosPar {
  return {
    bloco: texto(dados, "bloco"),
    pessoa1: texto(dados, "pessoa_1"),
    pessoa2: texto(dados, "pessoa_2"),
    observacao: texto(dados, "observacao"),
  };
}

export async function salvarPar(
  _estado: EstadoAcao | null,
  dados: FormData,
): Promise<EstadoAcao | null> {
  await exigirUsuario();
  const id = texto(dados, "id");
  const erro = await tentar(() =>
    id
      ? editarPar(obterPlanilha(), id, lerFormulario(dados))
      : adicionarPar(obterPlanilha(), lerFormulario(dados)),
  );
  if (erro) return erro;
  revalidatePath("/cortejo", "layout");
  redirect("/cortejo");
}

export async function moverParAcao(dados: FormData): Promise<void> {
  await exigirUsuario();
  await moverPar(obterPlanilha(), texto(dados, "id"), texto(dados, "direcao") === "cima" ? "cima" : "baixo");
  revalidatePath("/cortejo", "layout");
}

export async function excluirParAcao(dados: FormData): Promise<void> {
  await exigirUsuario();
  await excluirPar(obterPlanilha(), texto(dados, "id"));
  revalidatePath("/cortejo", "layout");
  redirect("/cortejo");
}
