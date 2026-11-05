"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tentar, texto, type EstadoAcao } from "@/lib/acao";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import {
  adicionarFamilia,
  editarFamilia,
  excluirFamilia,
  type DadosFamilia,
  type Lado,
} from "@/modulos/familias";

function lerFormulario(dados: FormData): DadosFamilia {
  return {
    nome: texto(dados, "nome"),
    lado: texto(dados, "lado") as Lado,
    observacao: texto(dados, "observacao"),
  };
}

function atualizarTelas() {
  revalidatePath("/familias", "layout");
  revalidatePath("/convidados", "layout");
}

export async function salvarFamilia(
  _estado: EstadoAcao | null,
  dados: FormData,
): Promise<EstadoAcao | null> {
  await exigirUsuario();
  const id = texto(dados, "id");
  let destino = id ? `/familias/${id}` : "/familias";
  const erro = await tentar(async () => {
    if (id) {
      await editarFamilia(obterPlanilha(), id, lerFormulario(dados));
    } else {
      const nova = await adicionarFamilia(obterPlanilha(), lerFormulario(dados));
      destino = `/familias/${nova.id}`;
    }
  });
  if (erro) return erro;
  atualizarTelas();
  redirect(destino);
}

export async function excluirFamiliaAcao(dados: FormData): Promise<void> {
  await exigirUsuario();
  await excluirFamilia(obterPlanilha(), texto(dados, "id"));
  atualizarTelas();
  redirect("/familias");
}
