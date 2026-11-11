"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tentar, texto, type EstadoAcao } from "@/lib/acao";
import { avisar } from "@/lib/avisos";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { adicionarPar, editarPar, excluirPar, listarPares, moverPar, type DadosPar } from "@/modulos/cortejo";

function lerFormulario(dados: FormData): DadosPar {
  return {
    bloco: texto(dados, "bloco"),
    pessoa1: texto(dados, "pessoa_1"),
    pessoa2: texto(dados, "pessoa_2"),
    observacao: texto(dados, "observacao"),
  };
}

const nomeDoPar = (p: { pessoa1: string; pessoa2: string }) =>
  [p.pessoa1, p.pessoa2].map((n) => n.trim()).filter(Boolean).join(" e ");

export async function salvarPar(
  _estado: EstadoAcao | null,
  dados: FormData,
): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const par = lerFormulario(dados);
  const erro = await tentar(() =>
    id ? editarPar(obterPlanilha(), id, par) : adicionarPar(obterPlanilha(), par),
  );
  if (erro) return erro;
  avisar(
    email,
    id ? `editou ${nomeDoPar(par)} no cortejo` : `adicionou ${nomeDoPar(par)} no cortejo (${par.bloco.trim()})`,
    "/cortejo",
  );
  revalidatePath("/cortejo", "layout");
  redirect("/cortejo");
}

export async function moverParAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  await moverPar(obterPlanilha(), texto(dados, "id"), texto(dados, "direcao") === "cima" ? "cima" : "baixo");
  avisar(email, "mudou a ordem do cortejo", "/cortejo");
  revalidatePath("/cortejo", "layout");
}

export async function excluirParAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const par = (await listarPares(obterPlanilha())).find((p) => p.id === id);
  await excluirPar(obterPlanilha(), id);
  if (par) avisar(email, `tirou ${nomeDoPar(par)} do cortejo`, "/cortejo");
  revalidatePath("/cortejo", "layout");
  redirect("/cortejo");
}
