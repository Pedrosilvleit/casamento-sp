"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tentar, texto, type EstadoAcao } from "@/lib/acao";
import { avisar } from "@/lib/avisos";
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
  NOME_RESERVADO,
  validarConvidado,
  type Convidado,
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
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const voltarPara = texto(dados, "voltar") || "/convidados";
  const opcoes = { confirmarExtra: texto(dados, "confirmar_extra") === "sim" };
  let pedirConfirmacao: string | undefined;
  /** Avisos para a outra pessoa, disparados só se tudo deu certo. */
  const avisos: [mensagem: string, link: string][] = [];
  const erro = await tentar(async () => {
    const planilha = obterPlanilha();
    const convidado = lerFormulario(dados);
    const atual = id ? await buscarConvidado(planilha, id) : null;
    if (atual && ehReservado(atual)) {
      // Vaga reservada: o formulário só manda a observação, e só ela é gravada.
      await editarConvidado(planilha, id, convidado);
      avisos.push(["mudou a observação de uma vaga RESERVADO", linkDoConvidado(NOME_RESERVADO)]);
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
      avisos.push([`criou a família ${familia.nome}`, `/familias/${familia.id}`]);
    }
    const salvo = await (id
      ? editarConvidado(planilha, id, convidado, opcoes)
      : adicionarConvidado(planilha, convidado, opcoes));
    avisos.push([id ? `editou os dados de ${quem(salvo)}` : `adicionou ${quem(salvo)}`, linkDoConvidado(salvo.nome)]);
  });
  if (erro) return erro;
  if (pedirConfirmacao) return { confirmar: pedirConfirmacao };
  for (const [mensagem, link] of avisos) avisar(email, mensagem, link);
  atualizarTelas();
  redirect(voltarPara.startsWith("/") ? voltarPara : "/convidados");
}

const linkDoConvidado = (nome: string) => `/convidados?busca=${encodeURIComponent(nome)}`;

/** Como o convidado aparece no aviso: "o convidado Ana", "a criança Noah", "uma vaga RESERVADO"… */
function quem(c: Convidado): string {
  if (ehReservado(c)) return "uma vaga RESERVADO";
  if (c.fornecedor) return `o fornecedor ${c.nome}`;
  return c.tipo === "crianca" ? `a criança ${c.nome}` : `o convidado ${c.nome}`;
}

export async function alternarPresencaAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const c = await alternarPresenca(obterPlanilha(), texto(dados, "id"), hojeIso());
  const mensagem =
    c.presenca === "confirmado"
      ? `confirmou a presença de ${c.nome}`
      : c.presenca === "nao_vai"
        ? `marcou que ${c.nome} não vai`
        : `voltou ${c.nome} para “sem resposta”`;
  avisar(email, mensagem, linkDoConvidado(c.nome));
  atualizarTelas();
}

export async function excluirConvidadoAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  const c = await buscarConvidado(obterPlanilha(), id);
  await excluirConvidado(obterPlanilha(), id);
  if (c) avisar(email, `tirou ${quem(c)} da lista de convidados`, "/convidados");
  atualizarTelas();
  redirect("/convidados");
}
