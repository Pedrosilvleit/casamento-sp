"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_AVISO } from "@/lib/aviso-rapido";
import { tentar, texto, type EstadoAcao } from "@/lib/acao";
import { avisar } from "@/lib/avisos";
import { formatarReais, lerValor } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { salvarTetoCasamento } from "@/modulos/casal";
import {
  adicionarContrato,
  adicionarPagamento,
  editarContrato,
  editarPagamento,
  excluirContrato,
  excluirPagamento,
  listarContratos,
  listarPagamentos,
  type DadosContrato,
  type DadosPagamento,
} from "@/modulos/financeiro-casamento";

function lerContrato(dados: FormData): DadosContrato {
  const situacao = texto(dados, "situacao");
  return {
    nome: texto(dados, "nome"),
    valorTotal: lerValor(texto(dados, "valor_total")),
    prazo: texto(dados, "prazo"),
    situacao: situacao === "quitado" ? "quitado" : situacao === "planejado" ? "planejado" : "em_aberto",
    observacao: texto(dados, "observacao"),
    categoria: texto(dados, "categoria"),
    valorOrcado: lerValor(texto(dados, "valor_orcado")),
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
  // A simulação do casal oferece as parcelas dos contratos.
  revalidatePath("/casal/simulacao");
  revalidatePath("/");
}

async function nomeDoContrato(id: string): Promise<string> {
  return (await listarContratos(obterPlanilha())).find((c) => c.id === id)?.nome ?? "contrato";
}

export async function salvarContrato(
  _estado: EstadoAcao | null,
  dados: FormData,
): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  let destino = `/financeiro-casamento/${id}`;
  const salvo: { c?: DadosContrato } = {};
  const erro = await tentar(async () => {
    const c = (salvo.c = lerContrato(dados));
    if (id) {
      await editarContrato(obterPlanilha(), id, c);
    } else {
      const novo = await adicionarContrato(obterPlanilha(), c);
      destino = `/financeiro-casamento/${novo.id}`;
    }
  });
  if (erro) return erro;
  if (salvo.c) {
    const c = salvo.c;
    avisar(
      email,
      id
        ? `editou o contrato ${c.nome.trim()}`
        : c.situacao === "planejado"
          ? `planejou ${c.nome.trim()} (${formatarReais(c.valorTotal > 0 ? c.valorTotal : (c.valorOrcado ?? 0))})`
          : `cadastrou o contrato ${c.nome.trim()} (${formatarReais(c.valorTotal)})`,
      destino,
    );
  }
  atualizarTelas();
  redirect(destino);
}

export async function excluirContratoAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const nome = await nomeDoContrato(id);
  await excluirContrato(obterPlanilha(), id);
  avisar(email, `excluiu o contrato ${nome}`, "/financeiro-casamento");
  atualizarTelas();
  redirect("/financeiro-casamento");
}

export async function salvarPagamento(
  _estado: EstadoAcao | null,
  dados: FormData,
): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const salvo: { p?: DadosPagamento } = {};
  const erro = await tentar(async () => {
    const p = (salvo.p = lerPagamento(dados));
    if (!p.contratoId) throw new Error("Escolha o contrato.");
    await (id ? editarPagamento(obterPlanilha(), id, p) : adicionarPagamento(obterPlanilha(), p));
  });
  if (erro) return erro;
  const p = salvo.p!;
  const contrato = await nomeDoContrato(p.contratoId);
  avisar(
    email,
    id
      ? `editou um pagamento de ${formatarReais(p.valor)} do ${contrato}`
      : `registrou um pagamento de ${formatarReais(p.valor)} no ${contrato}`,
    `/financeiro-casamento/${p.contratoId}`,
  );
  atualizarTelas();
  // Recado para a tela do contrato mostrar o aviso que desce e some.
  if (!id) (await cookies()).set(COOKIE_AVISO, "Pagamento registrado", { path: "/", maxAge: 30 });
  redirect(`/financeiro-casamento/${p.contratoId}`);
}

export async function salvarTetoAcao(
  _estado: EstadoAcao | null,
  dados: FormData,
): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const salvo = { teto: 0 };
  const erro = await tentar(async () => {
    salvo.teto = lerValor(texto(dados, "teto_casamento"));
    await salvarTetoCasamento(obterPlanilha(), salvo.teto);
  });
  if (erro) return erro;
  avisar(
    email,
    salvo.teto > 0 ? `definiu o teto do casamento em ${formatarReais(salvo.teto)}` : "tirou o teto do casamento",
    "/financeiro-casamento/orcamento",
  );
  atualizarTelas();
  redirect("/financeiro-casamento/orcamento");
}

export async function excluirPagamentoAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const contratoId = texto(dados, "contrato_id");
  const pagamento = (await listarPagamentos(obterPlanilha())).find((p) => p.id === id);
  await excluirPagamento(obterPlanilha(), id);
  if (pagamento) {
    avisar(
      email,
      `excluiu um pagamento de ${formatarReais(pagamento.valor)} do ${await nomeDoContrato(contratoId)}`,
      `/financeiro-casamento/${contratoId}`,
    );
  }
  atualizarTelas();
  redirect(`/financeiro-casamento/${contratoId}`);
}
