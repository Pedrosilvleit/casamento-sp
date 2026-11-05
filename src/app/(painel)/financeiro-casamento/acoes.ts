"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tentar, texto, type EstadoAcao } from "@/lib/acao";
import { lerValor } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import {
  adicionarContrato,
  adicionarPagamento,
  editarContrato,
  editarPagamento,
  excluirContrato,
  excluirPagamento,
  type DadosContrato,
  type DadosPagamento,
} from "@/modulos/financeiro-casamento";

function lerContrato(dados: FormData): DadosContrato {
  return {
    nome: texto(dados, "nome"),
    valorTotal: lerValor(texto(dados, "valor_total")),
    prazo: texto(dados, "prazo"),
    situacao: texto(dados, "situacao") === "quitado" ? "quitado" : "em_aberto",
    observacao: texto(dados, "observacao"),
  };
}

function lerPagamento(dados: FormData): DadosPagamento {
  return {
    data: texto(dados, "data"),
    contratoId: texto(dados, "contrato_id"),
    tipo: texto(dados, "tipo") === "entrada" ? "entrada" : "parcela",
    valor: lerValor(texto(dados, "valor")),
    observacao: texto(dados, "observacao"),
  };
}

function atualizarTelas() {
  revalidatePath("/financeiro-casamento", "layout");
  revalidatePath("/");
}

export async function salvarContrato(
  _estado: EstadoAcao | null,
  dados: FormData,
): Promise<EstadoAcao | null> {
  await exigirUsuario();
  const id = texto(dados, "id");
  let destino = `/financeiro-casamento/${id}`;
  const erro = await tentar(async () => {
    if (id) {
      await editarContrato(obterPlanilha(), id, lerContrato(dados));
    } else {
      const novo = await adicionarContrato(obterPlanilha(), lerContrato(dados));
      destino = `/financeiro-casamento/${novo.id}`;
    }
  });
  if (erro) return erro;
  atualizarTelas();
  redirect(destino);
}

export async function excluirContratoAcao(dados: FormData): Promise<void> {
  await exigirUsuario();
  await excluirContrato(obterPlanilha(), texto(dados, "id"));
  atualizarTelas();
  redirect("/financeiro-casamento");
}

export async function salvarPagamento(
  _estado: EstadoAcao | null,
  dados: FormData,
): Promise<EstadoAcao | null> {
  await exigirUsuario();
  const id = texto(dados, "id");
  const pagamento = lerPagamento(dados);
  const erro = await tentar(() =>
    id
      ? editarPagamento(obterPlanilha(), id, pagamento)
      : adicionarPagamento(obterPlanilha(), pagamento),
  );
  if (erro) return erro;
  atualizarTelas();
  redirect(`/financeiro-casamento/${pagamento.contratoId}`);
}

export async function excluirPagamentoAcao(dados: FormData): Promise<void> {
  await exigirUsuario();
  await excluirPagamento(obterPlanilha(), texto(dados, "id"));
  atualizarTelas();
  redirect(`/financeiro-casamento/${texto(dados, "contrato_id")}`);
}
