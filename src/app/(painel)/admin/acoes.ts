"use server";

import { revalidatePath } from "next/cache";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { migrar, type RelatorioMigracao } from "@/modulos/migracao";

export type EstadoMigracao = { relatorio?: RelatorioMigracao; erro?: string } | null;

export async function migrarAcao(): Promise<EstadoMigracao> {
  await exigirUsuario();
  try {
    const relatorio = await migrar(obterPlanilha());
    revalidatePath("/", "layout");
    return { relatorio };
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : String(erro) };
  }
}
