"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tentar, texto, type EstadoAcao } from "@/lib/acao";
import { lerValor } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import {
  adicionarLancamento,
  editarLancamento,
  excluirLancamento,
  type DadosLancamento,
} from "@/modulos/financeiro-casados";

function lerFormulario(dados: FormData): DadosLancamento {
  return {
    data: texto(dados, "data"),
    tipo: texto(dados, "tipo") === "entrada" ? "entrada" : "saida",
    descricao: texto(dados, "descricao"),
    categoria: texto(dados, "categoria"),
    valor: lerValor(texto(dados, "valor")),
  };
}

function atualizarTelas() {
  revalidatePath("/financeiro-casados", "layout");
  revalidatePath("/");
}

export async function salvarLancamento(
  _estado: EstadoAcao | null,
  dados: FormData,
): Promise<EstadoAcao | null> {
  await exigirUsuario();
  const id = texto(dados, "id");
  const erro = await tentar(() =>
    id
      ? editarLancamento(obterPlanilha(), id, lerFormulario(dados))
      : adicionarLancamento(obterPlanilha(), lerFormulario(dados)),
  );
  if (erro) return erro;
  atualizarTelas();
  redirect("/financeiro-casados");
}

export async function excluirLancamentoAcao(dados: FormData): Promise<void> {
  await exigirUsuario();
  await excluirLancamento(obterPlanilha(), texto(dados, "id"));
  atualizarTelas();
  redirect("/financeiro-casados");
}
