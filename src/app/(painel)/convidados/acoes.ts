"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { marcado, tentar, texto, type EstadoAcao } from "@/lib/acao";
import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import {
  adicionarConvidado,
  alternarPresenca,
  editarConvidado,
  excluirConvidado,
  type DadosConvidado,
} from "@/modulos/convidados";

function lerFormulario(dados: FormData): DadosConvidado {
  return {
    nome: texto(dados, "nome"),
    tipo: texto(dados, "tipo") === "crianca" ? "crianca" : "adulto",
    ate10Anos: marcado(dados, "ate_10_anos"),
    familiaId: texto(dados, "familia_id"),
    observacao: texto(dados, "observacao"),
  };
}

function atualizarTelas() {
  revalidatePath("/convidados");
  revalidatePath("/familias", "layout");
  revalidatePath("/");
}

export async function salvarConvidado(
  _estado: EstadoAcao | null,
  dados: FormData,
): Promise<EstadoAcao | null> {
  await exigirUsuario();
  const id = texto(dados, "id");
  const voltarPara = texto(dados, "voltar") || "/convidados";
  const erro = await tentar(() =>
    id
      ? editarConvidado(obterPlanilha(), id, lerFormulario(dados))
      : adicionarConvidado(obterPlanilha(), lerFormulario(dados)),
  );
  if (erro) return erro;
  atualizarTelas();
  redirect(voltarPara.startsWith("/") ? voltarPara : "/convidados");
}

export async function alternarPresencaAcao(dados: FormData): Promise<void> {
  await exigirUsuario();
  await alternarPresenca(obterPlanilha(), texto(dados, "id"), hojeIso());
  atualizarTelas();
}

export async function excluirConvidadoAcao(dados: FormData): Promise<void> {
  await exigirUsuario();
  await excluirConvidado(obterPlanilha(), texto(dados, "id"));
  atualizarTelas();
  redirect("/convidados");
}
