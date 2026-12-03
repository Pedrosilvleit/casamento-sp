"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tentar, texto, type EstadoAcao } from "@/lib/acao";
import { avisar } from "@/lib/avisos";
import { formatarData, formatarReais, hojeIso, lerValor } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { avaliarAporte } from "@/modulos/casal-ciclo";
import {
  adicionarLancamentoCasal,
  adicionarMovimento,
  carregarCasal,
  cicloDeHoje,
  confirmarContaFixa,
  criarCategoriasSugeridas,
  editarLancamentoCasal,
  excluirCategoria,
  excluirContaFixa,
  excluirInvestimento,
  excluirLancamentoCasal,
  excluirMovimento,
  listarCategorias,
  listarContasFixas,
  listarInvestimentos,
  listarLancamentosCasal,
  salvarAjustesCiclo,
  salvarCategoria,
  salvarConfigCasal,
  salvarContaFixa,
  salvarInvestimento,
  type Finalidade,
} from "@/modulos/casal";

const valor = (dados: FormData, campo: string) => {
  const t = texto(dados, campo).trim();
  return t ? lerValor(t) : 0;
};
const tipo = (dados: FormData) => (texto(dados, "tipo") === "entrada" ? "entrada" : "saida") as "entrada" | "saida";

function atualizar() {
  revalidatePath("/casal", "layout");
  revalidatePath("/");
}

/** Só caminhos do próprio app (evita redirecionar para fora). */
const destino = (dados: FormData, padrao: string) => {
  const v = texto(dados, "voltar");
  return v.startsWith("/") && !v.startsWith("//") ? v : padrao;
};

// ---------- saldo inicial e categorias sugeridas ----------

export async function salvarConfigAcao(_e: EstadoAcao | null, dados: FormData): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const erro = await tentar(() =>
    salvarConfigCasal(obterPlanilha(), { saldoInicial: valor(dados, "saldo_inicial"), dataInicial: texto(dados, "data_inicial") }),
  );
  if (erro) return erro;
  await criarCategoriasSugeridas(obterPlanilha());
  avisar(email, `definiu o saldo inicial dos Lançamentos Casal (${formatarReais(valor(dados, "saldo_inicial"))})`, "/casal");
  atualizar();
  redirect(destino(dados, "/casal"));
}

export async function criarSugeridasAcao(): Promise<void> {
  await exigirUsuario();
  await criarCategoriasSugeridas(obterPlanilha());
  atualizar();
}

// ---------- lançamentos ----------

export async function salvarLancamentoAcao(_e: EstadoAcao | null, dados: FormData): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const salvo: { mensagem?: string } = {};
  const erro = await tentar(async () => {
    const planilha = obterPlanilha();
    const d = {
      data: texto(dados, "data"),
      tipo: tipo(dados),
      valor: valor(dados, "valor"),
      categoriaId: texto(dados, "categoria_id"),
      descricao: texto(dados, "descricao"),
      fixoId: texto(dados, "fixo_id"),
    };
    const l = id ? await editarLancamentoCasal(planilha, id, d) : await adicionarLancamentoCasal(planilha, d, email);
    const categoria = (await listarCategorias(planilha)).find((c) => c.id === l.categoriaId)?.nome ?? "";
    const oque = `${l.tipo === "entrada" ? "uma entrada" : "um gasto"} de ${formatarReais(l.valor)} em ${categoria}`;
    salvo.mensagem = id ? `editou ${oque}` : `lançou ${oque}`;
  });
  if (erro) return erro;
  if (salvo.mensagem) avisar(email, `${salvo.mensagem} (Lançamentos Casal)`, "/casal");
  atualizar();
  redirect(destino(dados, "/casal"));
}

export async function excluirLancamentoAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const l = (await listarLancamentosCasal(obterPlanilha())).find((x) => x.id === id);
  await excluirLancamentoCasal(obterPlanilha(), id);
  if (l) avisar(email, `excluiu o lançamento ${l.descricao} (${formatarReais(l.valor)}) dos Lançamentos Casal`, "/casal");
  atualizar();
  redirect("/casal");
}

export async function confirmarFixoAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const l = await confirmarContaFixa(obterPlanilha(), texto(dados, "fixo_id"), texto(dados, "data"), valor(dados, "valor"), email);
  avisar(email, `confirmou ${l.descricao} (${formatarReais(l.valor)}) nos Lançamentos Casal`, "/casal");
  atualizar();
}

// ---------- contas fixas ----------

export async function salvarFixoAcao(_e: EstadoAcao | null, dados: FormData): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const d = {
    descricao: texto(dados, "descricao"),
    tipo: tipo(dados),
    valor: 0,
    dia: Number(texto(dados, "dia")),
    categoriaId: texto(dados, "categoria_id"),
    inicio: texto(dados, "inicio"),
    fim: texto(dados, "fim"),
  };
  const erro = await tentar(async () => {
    d.valor = valor(dados, "valor");
    await salvarContaFixa(obterPlanilha(), d, id || undefined);
  });
  if (erro) return erro;
  avisar(email, `${id ? "editou" : "cadastrou"} a conta fixa ${d.descricao.trim()} (${formatarReais(d.valor)} todo dia ${d.dia})`, "/casal/fixos");
  atualizar();
  redirect("/casal/fixos");
}

export async function excluirFixoAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const f = (await listarContasFixas(obterPlanilha())).find((x) => x.id === id);
  await excluirContaFixa(obterPlanilha(), id);
  if (f) avisar(email, `excluiu a conta fixa ${f.descricao}`, "/casal/fixos");
  atualizar();
  redirect("/casal/fixos");
}

// ---------- categorias ----------

export async function salvarCategoriaAcao(_e: EstadoAcao | null, dados: FormData): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const d = {
    nome: texto(dados, "nome"),
    tipo: tipo(dados),
    diario: texto(dados, "diario") === "sim",
    mediaMensal: 0,
  };
  const erro = await tentar(async () => {
    d.mediaMensal = valor(dados, "media_mensal");
    await salvarCategoria(obterPlanilha(), d, id || undefined);
  });
  if (erro) return erro;
  avisar(email, `${id ? "editou" : "criou"} a categoria ${d.nome.trim()}`, "/casal/categorias");
  atualizar();
  redirect("/casal/categorias");
}

export async function excluirCategoriaAcao(_e: EstadoAcao | null, dados: FormData): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const c = (await listarCategorias(obterPlanilha())).find((x) => x.id === id);
  const erro = await tentar(() => excluirCategoria(obterPlanilha(), id));
  if (erro) return erro;
  if (c) avisar(email, `excluiu a categoria ${c.nome}`, "/casal/categorias");
  atualizar();
  redirect("/casal/categorias");
}

// ---------- investimentos ----------

export async function salvarInvestimentoAcao(_e: EstadoAcao | null, dados: FormData): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const d = { nome: texto(dados, "nome"), tipo: texto(dados, "tipo_investimento"), taxaMensal: 0, observacao: texto(dados, "observacao"), finalidade: texto(dados, "finalidade") as Finalidade };
  const erro = await tentar(async () => {
    const t = texto(dados, "taxa_mensal").trim();
    d.taxaMensal = t ? lerValor(t) : 0;
    await salvarInvestimento(obterPlanilha(), d, id || undefined);
  });
  if (erro) return erro;
  avisar(email, `${id ? "editou" : "cadastrou"} o investimento ${d.nome.trim()}`, "/casal/investimentos");
  atualizar();
  redirect("/casal/investimentos");
}

export async function excluirInvestimentoAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const i = (await listarInvestimentos(obterPlanilha())).find((x) => x.id === id);
  await excluirInvestimento(obterPlanilha(), id);
  if (i) avisar(email, `excluiu o investimento ${i.nome}`, "/casal/investimentos");
  atualizar();
  redirect("/casal/investimentos");
}

export async function adicionarMovimentoAcao(_e: EstadoAcao | null, dados: FormData): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const tipoMov = texto(dados, "tipo_movimento");
  const t = tipoMov === "resgate" ? "resgate" : tipoMov === "saldo" ? "saldo" : "aporte";
  const salvo: { nome?: string; v?: number } = {};

  // Aporte que deixa a conta negativa antes da próxima entrada: pergunta antes de gravar.
  if (t === "aporte" && texto(dados, "confirmar_extra") !== "sim") {
    let v = 0;
    try {
      v = valor(dados, "valor");
    } catch {
      v = 0; // valor inválido: o erro aparece logo abaixo, ao tentar gravar
    }
    const hoje = hojeIso();
    const data = texto(dados, "data") || hoje;
    const quando = data < hoje ? hoje : data;
    // O ciclo que começa no dia do aporte (até a próxima entrada depois dele).
    const a = avaliarAporte(cicloDeHoje(await carregarCasal(obterPlanilha()), hoje, quando), v, quando);
    if (a.noCiclo && a.primeiroNegativo && a.menorDepois && a.menorDepois.saldo < 0) {
      return {
        tituloConfirmar: "O saldo vai ficar negativo",
        confirmar: `Guardando ${formatarReais(v)}, a conta fica negativa a partir de ${formatarData(a.primeiroNegativo)} e chega a ${formatarReais(a.menorDepois.saldo)} em ${formatarData(a.menorDepois.data)}, antes da próxima entrada. Guardar mesmo assim?`,
      };
    }
  }

  const erro = await tentar(async () => {
    const investimentoId = texto(dados, "investimento_id");
    salvo.v = valor(dados, "valor");
    await adicionarMovimento(obterPlanilha(), {
      investimentoId,
      data: texto(dados, "data"),
      tipo: t,
      valor: salvo.v,
      observacao: texto(dados, "observacao"),
    });
    salvo.nome = (await listarInvestimentos(obterPlanilha())).find((i) => i.id === investimentoId)?.nome;
  });
  if (erro) return erro;
  const frase =
    t === "aporte" ? "guardou" : t === "resgate" ? "resgatou" : "atualizou o saldo para";
  avisar(email, `${frase} ${formatarReais(salvo.v ?? 0)} ${t === "saldo" ? "em" : t === "aporte" ? "em" : "de"} ${salvo.nome ?? "investimento"}`, "/casal/investimentos");
  atualizar();
  redirect("/casal/investimentos");
}

export async function excluirMovimentoAcao(dados: FormData): Promise<void> {
  await exigirUsuario();
  await excluirMovimento(obterPlanilha(), texto(dados, "id"));
  atualizar();
  redirect("/casal/investimentos");
}

// ---------- ciclo de investimento ----------

export async function salvarAjustesCicloAcao(_e: EstadoAcao | null, dados: FormData): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const reserva = { v: 0 };
  const erro = await tentar(async () => {
    reserva.v = valor(dados, "reserva_minima");
    await salvarAjustesCiclo(obterPlanilha(), { reservaMinima: reserva.v, marcoId: texto(dados, "marco_ciclo") });
  });
  if (erro) return erro;
  avisar(email, `ajustou a reserva mínima da conta para ${formatarReais(reserva.v)}`, "/casal/investimentos");
  atualizar();
  return null;
}
