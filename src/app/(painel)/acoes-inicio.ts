"use server";

import { revalidatePath } from "next/cache";
import { texto } from "@/lib/acao";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { definirVisibilidade, type BlocoInicio } from "@/modulos/preferencias";

export async function alternarBlocoAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  await definirVisibilidade(
    obterPlanilha(),
    email,
    texto(dados, "bloco") as BlocoInicio,
    texto(dados, "visivel") === "sim",
  );
  revalidatePath("/");
}
