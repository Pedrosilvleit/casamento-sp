"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tentar, texto, type EstadoAcao } from "@/lib/acao";
import { avisar } from "@/lib/avisos";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import {
  adicionarFamilia,
  adicionarNaFamilia,
  editarFamilia,
  excluirFamilia,
  listarFamilias,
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
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const familia = lerFormulario(dados);
  let destino = id ? `/familias/${id}` : "/familias";
  const erro = await tentar(async () => {
    if (id) {
      await editarFamilia(obterPlanilha(), id, familia);
    } else {
      const nova = await adicionarFamilia(obterPlanilha(), familia);
      destino = `/familias/${nova.id}`;
    }
  });
  if (erro) return erro;
  avisar(email, id ? `editou a família ${familia.nome.trim()}` : `criou a família ${familia.nome.trim()}`, destino);
  atualizarTelas();
  redirect(destino);
}

export async function excluirFamiliaAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const familia = (await listarFamilias(obterPlanilha())).find((f) => f.id === id);
  await excluirFamilia(obterPlanilha(), id);
  if (familia) avisar(email, `excluiu a família ${familia.nome}`, "/familias");
  atualizarTelas();
  redirect("/familias");
}

/** Janela "Adicionar convidados" da família: coloca as pessoas escolhidas (já confirmadas) na família. */
export async function adicionarNaFamiliaAcao(
  familiaId: string,
  convidadoIds: string[],
): Promise<{ nomes: string[] } | { erro: string }> {
  const email = await exigirUsuario();
  try {
    const planilha = obterPlanilha();
    const nomes = await adicionarNaFamilia(planilha, String(familiaId), convidadoIds.map(String));
    const familia = (await listarFamilias(planilha)).find((f) => f.id === familiaId);
    if (nomes.length > 0 && familia) {
      avisar(
        email,
        `adicionou ${nomes.length === 1 ? nomes[0] : `${nomes.length} pessoas`} à ${familia.nome}`,
        `/familias/${familiaId}`,
      );
    }
    atualizarTelas();
    return { nomes };
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Não deu para salvar. Tente de novo." };
  }
}
