"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tentar, texto, type EstadoAcao } from "@/lib/acao";
import { avisar } from "@/lib/avisos";
import { formatarReais, lerValor } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import {
  adicionarLancamento,
  editarLancamento,
  excluirLancamento,
  listarLancamentos,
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

const LINK = "/financeiro-casados";

export async function salvarLancamento(
  _estado: EstadoAcao | null,
  dados: FormData,
): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const salvo: { l?: DadosLancamento } = {}; // lerFormulario pode falhar (valor inválido): fica dentro do tentar
  const erro = await tentar(async () => {
    const l = (salvo.l = lerFormulario(dados));
    await (id ? editarLancamento(obterPlanilha(), id, l) : adicionarLancamento(obterPlanilha(), l));
  });
  if (erro) return erro;
  const l = salvo.l;
  if (l) {
    const oque = `${l.tipo === "entrada" ? "uma entrada" : "uma saída"} de ${formatarReais(l.valor)} (${l.descricao.trim()})`;
    avisar(email, id ? `editou ${oque} nas finanças do casal` : `lançou ${oque} nas finanças do casal`, LINK);
  }
  atualizarTelas();
  redirect(LINK);
}

export async function excluirLancamentoAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const l = (await listarLancamentos(obterPlanilha())).find((x) => x.id === id);
  await excluirLancamento(obterPlanilha(), id);
  if (l) avisar(email, `excluiu o lançamento ${l.descricao} (${formatarReais(l.valor)}) das finanças do casal`, LINK);
  atualizarTelas();
  redirect(LINK);
}
