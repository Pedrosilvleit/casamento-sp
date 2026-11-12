"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { marcado, tentar, texto, type EstadoAcao } from "@/lib/acao";
import { obterAgenda } from "@/lib/agenda";
import { avisar } from "@/lib/avisos";
import { formatarData, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { nomeDaPessoa } from "@/modulos/atividades";
import {
  LINK_AGENDA,
  conflitos,
  descreverQuando,
  excluirDose,
  excluirMarcador,
  lerAvisos,
  listarMarcadores,
  salvarMarcador,
  type Marcador,
  marcarEventoComoAvisado,
  registrarDose,
  salvarMedicacao,
  validarEvento,
} from "@/modulos/agenda";
import { somarDias } from "@/modulos/casal-calculo";

function atualizar() {
  revalidatePath(LINK_AGENDA);
}

export async function salvarEventoAcao(_e: EstadoAcao | null, dados: FormData): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  let destino = LINK_AGENDA;
  const erro = await tentar(async () => {
    // Ao editar, quem marcou continua sendo quem marcou.
    const autor = (id && texto(dados, "autor_original")) || email;
    const evento = validarEvento(
      {
        titulo: texto(dados, "titulo"),
        data: texto(dados, "data"),
        dataFim: texto(dados, "data_fim"),
        diaInteiro: marcado(dados, "dia_inteiro"),
        inicio: texto(dados, "inicio"),
        fim: texto(dados, "fim"),
        local: texto(dados, "local"),
        observacao: texto(dados, "observacao"),
        avisos: lerAvisos(texto(dados, "avisos")),
        marcador: texto(dados, "marcador"),
      },
      autor,
      await listarMarcadores(obterPlanilha()),
    );
    const agenda = obterAgenda();

    if (texto(dados, "confirmar_extra") !== "sim") {
      const ocupados = conflitos(
        (await agenda.listar(evento.data, evento.dataFim ?? evento.data)).filter((e) => e.tipo === "evento"),
        evento.data,
        evento.dataFim ?? "",
        id,
      );
      if (ocupados.length > 0) {
        const lista = ocupados.map((e) => `"${e.titulo}" (${e.autor ? nomeDaPessoa(e.autor) : "agenda"})`).join(", ");
        throw new ConfirmarData(`Nessa data já tem ${lista}. Marcar mesmo assim?`);
      }
    }

    const quando = descreverQuando({ ...evento, dataFim: evento.dataFim ?? evento.data, inicio: evento.inicio ?? "", fim: evento.fim ?? "" });
    if (id) {
      await agenda.atualizar(id, evento);
      avisar(email, `alterou o evento: ${evento.titulo}, ${quando}`, `${LINK_AGENDA}?dia=${evento.data}`);
    } else {
      const criado = await agenda.criar(evento);
      // O aviso vai agora; o despertador não deve avisar de novo como "evento novo".
      await marcarEventoComoAvisado(obterPlanilha(), criado.idBase, new Date());
      avisar(email, `marcou um evento: ${evento.titulo}, ${quando}`, `${LINK_AGENDA}?dia=${evento.data}`);
    }
    destino = `${LINK_AGENDA}?mes=${evento.data.slice(0, 7)}&dia=${evento.data}`;
  });
  if (erro) {
    return erro.erro?.startsWith(PREFIXO_CONFIRMAR)
      ? { confirmar: erro.erro.slice(PREFIXO_CONFIRMAR.length), tituloConfirmar: "Data já ocupada" }
      : erro;
  }
  atualizar();
  redirect(destino);
}

const PREFIXO_CONFIRMAR = "confirmar:";
class ConfirmarData extends Error {
  constructor(mensagem: string) {
    super(`${PREFIXO_CONFIRMAR}${mensagem}`);
  }
}

export async function excluirEventoAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  if (!id) return;
  await obterAgenda().excluir(id);
  const titulo = texto(dados, "titulo");
  const data = texto(dados, "data");
  avisar(email, `desmarcou o evento: ${titulo}${data ? ` (${formatarData(data)})` : ""}`, LINK_AGENDA);
  atualizar();
}

// ---------- marcadores de cor ----------

/** Chamada direto do formulário do evento (cria o marcador sem sair dele). */
export async function salvarMarcadorAcao(dados: {
  id?: string;
  nome: string;
  cor: string;
}): Promise<{ marcador?: Marcador; erro?: string }> {
  await exigirUsuario();
  try {
    const marcador = await salvarMarcador(obterPlanilha(), dados);
    atualizar();
    return { marcador };
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Não deu para salvar o marcador." };
  }
}

export async function excluirMarcadorAcao(dados: FormData): Promise<void> {
  await exigirUsuario();
  const id = texto(dados, "id");
  if (id) await excluirMarcador(obterPlanilha(), id);
  atualizar();
}

// ---------- medicação ----------

export async function salvarMedicacaoAcao(_e: EstadoAcao | null, dados: FormData): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const erro = await tentar(() =>
    salvarMedicacao(
      obterPlanilha(),
      obterAgenda(),
      {
        nome: texto(dados, "nome"),
        intervaloDias: Number(texto(dados, "intervalo")),
        horario: texto(dados, "horario"),
        primeiraDose: texto(dados, "primeira_dose"),
      },
      email,
    ),
  );
  if (erro) return erro;
  avisar(email, `ajustou o controle da medicação`, `${LINK_AGENDA}#medicacao`);
  atualizar();
  redirect(`${LINK_AGENDA}#medicacao`);
}

export async function registrarDoseAcao(_e: EstadoAcao | null, dados: FormData): Promise<EstadoAcao | null> {
  const email = await exigirUsuario();
  const hoje = hojeIso();
  const data = texto(dados, "data") || hoje;
  let proxima = "";
  const erro = await tentar(async () => {
    proxima = await registrarDose(obterPlanilha(), obterAgenda(), data, email, new Date());
  });
  if (erro) return erro;
  const quando = data === hoje ? "hoje" : data === somarDias(hoje, -1) ? "ontem" : `em ${formatarData(data)}`;
  avisar(email, `registrou a dose da medicação (${quando}). Próxima: ${formatarData(proxima)}`, `${LINK_AGENDA}#medicacao`);
  atualizar();
  return null;
}

export async function excluirDoseAcao(dados: FormData): Promise<void> {
  const email = await exigirUsuario();
  const id = texto(dados, "id");
  if (!id) return;
  await excluirDose(obterPlanilha(), obterAgenda(), id, email);
  atualizar();
}
