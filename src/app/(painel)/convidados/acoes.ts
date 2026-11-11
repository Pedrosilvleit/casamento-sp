"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tentar, texto, type EstadoAcao } from "@/lib/acao";
import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import {
  adicionarConvidado,
  alternarPresenca,
  buscarConvidado,
  editarConvidado,
  ehReservado,
  excluirConvidado,
  conferirVaga,
  PrecisaConfirmarExtra,
  validarConvidado,
  type DadosConvidado,
} from "@/modulos/convidados";
import { adicionarFamilia, NOVA_FAMILIA, type Lado } from "@/modulos/familias";

function lerFormulario(dados: FormData): DadosConvidado {
  return {
    nome: texto(dados, "nome"),
    tipo: texto(dados, "tipo") === "crianca" ? "crianca" : "adulto",
    ate10Anos: texto(dados, "tipo") === "crianca",
    familiaId: texto(dados, "familia_id"),
    observacao: texto(dados, "observacao"),
    reservado: texto(dados, "reservado") === "sim",
    fornecedor: texto(dados, "fornecedor") === "sim",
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
  const opcoes = { confirmarExtra: texto(dados, "confirmar_extra") === "sim" };
  let pedirConfirmacao: string | undefined;
  const erro = await tentar(async () => {
    const planilha = obterPlanilha();
    const convidado = lerFormulario(dados);
    const atual = id ? await buscarConvidado(planilha, id) : null;
    if (atual && ehReservado(atual)) {
      // Vaga reservada: o formulário só manda a observação, e só ela é gravada.
      await editarConvidado(planilha, id, convidado);
      return;
    }
    try {
      // Confere nome e vaga antes de criar uma família nova, para não deixar família solta.
      const limpo = validarConvidado({ ...convidado, familiaId: "" });
      await conferirVaga(planilha, limpo, opcoes, id || undefined);
    } catch (e) {
      if (e instanceof PrecisaConfirmarExtra) {
        pedirConfirmacao = e.message;
        return;
      }
      throw e;
    }
    if (convidado.familiaId === NOVA_FAMILIA) {
      const familia = await adicionarFamilia(planilha, {
        nome: texto(dados, "nova_familia_nome"),
        lado: (texto(dados, "nova_familia_lado") || "ambos") as Lado,
        observacao: "",
      });
      convidado.familiaId = familia.id;
    }
    await (id
      ? editarConvidado(planilha, id, convidado, opcoes)
      : adicionarConvidado(planilha, convidado, opcoes));
  });
  if (erro) return erro;
  if (pedirConfirmacao) return { confirmar: pedirConfirmacao };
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
