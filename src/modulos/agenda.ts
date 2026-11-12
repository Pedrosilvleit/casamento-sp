/**
 * Agenda do casal: eventos dos dois (Google Agenda compartilhado), quem marcou cada um,
 * avisos antes do evento e o controle da medicação que se repete a cada N dias.
 *
 * Tudo aqui recebe a planilha, a agenda e o relógio como parâmetros (testável sem o Google).
 */
import type { AcessoAgenda, EventoAgenda, NovoEvento } from "@/lib/agenda/tipos";
import type { AcessoPlanilha, DefinicaoAba } from "@/lib/planilha/tipos";
import { formatarData, hojeIso } from "@/lib/formato";
import {
  nomeDaPessoa,
  notificarOutros,
  notificarTodos,
  registrarAtividade,
  type ConteudoNotificacao,
  type Enviador,
} from "./atividades";
import { somarDias } from "./casal-calculo";

export const LINK_AGENDA = "/agenda";

// ---------- quem marcou ----------

export type Pessoa = "pedro" | "sophia" | "outro";

export function pessoaDoEmail(email: string): Pessoa {
  const nome = email ? nomeDaPessoa(email) : "";
  return nome === "Pedro" ? "pedro" : nome === "Sophia" ? "sophia" : "outro";
}

// ---------- marcadores de cor ----------

/**
 * Cores que dá para escolher num marcador. São cores de evento do próprio Google Agenda
 * (`google` = colorId), para a cor aparecer também no celular. Ficam de fora as que se
 * confundem com as reservadas: sálvia (Pedro), rosé/flamingo (Sophia), dourado/banana
 * (medicação) e o verde manjericão.
 */
export const CORES_MARCADOR = [
  { id: "lavanda", nome: "Lavanda", hex: "#7986cb", google: "1" },
  { id: "uva", nome: "Uva", hex: "#8e24aa", google: "3" },
  { id: "tangerina", nome: "Tangerina", hex: "#f4511e", google: "6" },
  { id: "pavao", nome: "Azul pavão", hex: "#039be5", google: "7" },
  { id: "grafite", nome: "Grafite", hex: "#616161", google: "8" },
  { id: "mirtilo", nome: "Mirtilo", hex: "#3f51b5", google: "9" },
  { id: "tomate", nome: "Vermelho", hex: "#d50000", google: "11" },
] as const;

export type IdCor = (typeof CORES_MARCADOR)[number]["id"];

export const ABA_MARCADORES: DefinicaoAba = {
  nome: "Marcadores",
  colunas: ["id", "nome", "cor"],
};

export interface Marcador {
  id: string;
  nome: string;
  cor: IdCor;
}

export function corDoMarcador(cor: string) {
  return CORES_MARCADOR.find((c) => c.id === cor);
}

export async function listarMarcadores(planilha: AcessoPlanilha): Promise<Marcador[]> {
  return (await planilha.listar(ABA_MARCADORES))
    .filter((r) => r.nome && corDoMarcador(r.cor))
    .map((r) => ({ id: r.id, nome: r.nome, cor: r.cor as IdCor }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export async function salvarMarcador(
  planilha: AcessoPlanilha,
  dados: { id?: string; nome: string; cor: string },
): Promise<Marcador> {
  const nome = dados.nome.trim().slice(0, 40);
  if (!nome) throw new Error("Dê um nome ao marcador (ex.: Casamento, Saúde, Família).");
  if (!corDoMarcador(dados.cor)) {
    throw new Error("Escolha uma das cores. Sálvia, rosé e dourado ficam reservadas para Pedro, Sophia e a medicação.");
  }
  const existentes = await listarMarcadores(planilha);
  const repetido = existentes.find((m) => m.id !== dados.id && m.nome.toLowerCase() === nome.toLowerCase());
  if (repetido) throw new Error(`Já existe o marcador "${repetido.nome}".`);
  const linha = { nome, cor: dados.cor };
  const r = dados.id ? await planilha.atualizar(ABA_MARCADORES, dados.id, linha) : await planilha.adicionar(ABA_MARCADORES, linha);
  return { id: r.id, nome: r.nome, cor: r.cor as IdCor };
}

/** Os eventos que usavam o marcador voltam para a cor de quem marcou. */
export async function excluirMarcador(planilha: AcessoPlanilha, id: string): Promise<void> {
  await planilha.excluir(ABA_MARCADORES, id);
}

// ---------- avisos ----------

/** Evento marcado direto no celular (sem escolha de aviso): 1 dia e 1 hora antes. */
export const AVISO_PADRAO = [1440, 60];

export const PRESETS_AVISO: { id: string; rotulo: string; minutos: number[] }[] = [
  { id: "nenhum", rotulo: "Sem aviso", minutos: [] },
  { id: "1h", rotulo: "1 hora antes", minutos: [60] },
  { id: "1d", rotulo: "1 dia antes", minutos: [1440] },
  { id: "1d1h", rotulo: "1 dia e 1 hora antes", minutos: [1440, 60] },
  { id: "1s1d", rotulo: "1 semana e 1 dia antes", minutos: [10080, 1440] },
];

export const UNIDADES_AVISO = [
  { id: "min", rotulo: "minutos", minutos: 1 },
  { id: "horas", rotulo: "horas", minutos: 60 },
  { id: "dias", rotulo: "dias", minutos: 1440 },
  { id: "semanas", rotulo: "semanas", minutos: 10080 },
] as const;

export const MAXIMO_AVISOS = 6;
const MAIOR_ANTECEDENCIA = 60 * 1440; // 60 dias

/** Sem repetidos, do mais longe para o mais perto, no máximo 6. */
export function normalizarAvisos(lista: number[]): number[] {
  const validos = lista.map((m) => Math.round(m)).filter((m) => Number.isFinite(m) && m >= 0 && m <= MAIOR_ANTECEDENCIA);
  return [...new Set(validos)].sort((a, b) => b - a).slice(0, MAXIMO_AVISOS);
}

/** "1440,60" → [1440, 60]. Texto vazio = sem aviso. */
export function lerAvisos(texto: string): number[] {
  if (!texto.trim()) return [];
  return normalizarAvisos(texto.split(",").map((t) => Number(t.trim())));
}

/** 60 → "1 hora antes"; 2880 → "2 dias antes"; 0 → "na hora". */
export function descreverAntecedencia(minutos: number): string {
  if (minutos === 0) return "na hora";
  const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;
  if (minutos % 10080 === 0) return `${plural(minutos / 10080, "semana", "semanas")} antes`;
  if (minutos % 1440 === 0) return `${plural(minutos / 1440, "dia", "dias")} antes`;
  if (minutos % 60 === 0) return `${plural(minutos / 60, "hora", "horas")} antes`;
  return `${plural(minutos, "minuto", "minutos")} antes`;
}

export function descreverAvisos(lista: number[] | null): string {
  const avisos = lista ?? AVISO_PADRAO;
  if (avisos.length === 0) return "sem aviso";
  const juntar = (p: string[]) => (p.length === 1 ? p[0] : `${p.slice(0, -1).join(", ")} e ${p.at(-1)}`);
  const antes = avisos.filter((m) => m > 0).map((m) => descreverAntecedencia(m).replace(/ antes$/, ""));
  const naHora = avisos.includes(0);
  if (antes.length === 0) return "na hora";
  return `${juntar(antes)} antes${naHora ? " e na hora" : ""}`;
}

// ---------- datas ----------

/** Hora usada nos avisos de evento de dia inteiro ("1 dia antes" = véspera às 9h). */
export const HORA_DIA_INTEIRO = "09:00";

/** Instante (ms) em que o evento começa, no fuso de São Paulo. */
export function momentoDoEvento(e: Pick<EventoAgenda, "data" | "inicio">): number {
  return Date.parse(`${e.data}T${e.inicio || HORA_DIA_INTEIRO}:00-03:00`);
}

const SEMANA = ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."];

/** "2026-11-20" → "sex., 20/11" */
export function diaCurto(data: string): string {
  const d = new Date(`${data}T12:00:00Z`);
  return `${SEMANA[d.getUTCDay()]} ${formatarData(data).slice(0, 5)}`.replace(". ", "., ");
}

/** "sex., 20/11 às 20:00", "sex., 20/11 (dia inteiro)", "20/11 a 22/11". */
export function descreverQuando(e: Pick<EventoAgenda, "data" | "dataFim" | "inicio" | "fim">): string {
  if (e.dataFim && e.dataFim > e.data) {
    const de = e.inicio ? `${diaCurto(e.data)} às ${e.inicio}` : diaCurto(e.data);
    return `${de} até ${diaCurto(e.dataFim)}${e.fim && e.inicio ? ` às ${e.fim}` : ""}`;
  }
  if (!e.inicio) return `${diaCurto(e.data)} (dia inteiro)`;
  return `${diaCurto(e.data)} às ${e.inicio}${e.fim ? `–${e.fim}` : ""}`;
}

/** Domingo da semana do dia (a mesma semana do calendário da Agenda). */
export function inicioDaSemana(dia: string): string {
  return somarDias(dia, -new Date(`${dia}T12:00:00Z`).getUTCDay());
}

/** Eventos que ocupam o dia (inclui os de vários dias que passam por ele). */
export function eventosDoDia<T extends Pick<EventoAgenda, "data" | "dataFim">>(eventos: T[], dia: string): T[] {
  return eventos.filter((e) => e.data <= dia && (e.dataFim || e.data) >= dia);
}

/** Eventos que já ocupam algum dia entre `data` e `dataFim` (para não marcar dois na mesma data). */
export function conflitos(eventos: EventoAgenda[], data: string, dataFim: string, ignorarId = ""): EventoAgenda[] {
  const fim = dataFim && dataFim > data ? dataFim : data;
  return eventos.filter((e) => e.id !== ignorarId && e.data <= fim && (e.dataFim || e.data) >= data);
}

// ---------- validação ----------

export interface DadosEvento {
  titulo: string;
  data: string;
  dataFim: string;
  diaInteiro: boolean;
  inicio: string;
  fim: string;
  local: string;
  observacao: string;
  avisos: number[];
  /** Id do marcador (vazio = cor de quem marcou). */
  marcador?: string;
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}$/;

/** Confere o formulário e devolve o evento pronto para gravar. */
export function validarEvento(d: DadosEvento, autor: string, marcadores: Marcador[] = []): NovoEvento {
  const titulo = d.titulo.trim();
  if (!titulo) throw new Error("Dê um nome ao evento.");
  if (!DATA.test(d.data)) throw new Error("Escolha o dia do evento.");
  const dataFim = d.dataFim && DATA.test(d.dataFim) ? d.dataFim : d.data;
  if (dataFim < d.data) throw new Error("O último dia não pode ser antes do primeiro.");
  let inicio = "";
  let fim = "";
  if (!d.diaInteiro) {
    if (!HORA.test(d.inicio)) throw new Error("Informe o horário do evento (ou marque \"dia inteiro\").");
    inicio = d.inicio;
    if (d.fim) {
      if (!HORA.test(d.fim)) throw new Error("Horário de término inválido.");
      if (dataFim === d.data && d.fim <= d.inicio) throw new Error("O término precisa ser depois do início.");
      fim = d.fim;
    }
  }
  return {
    titulo: titulo.slice(0, 200),
    data: d.data,
    dataFim,
    inicio,
    fim,
    local: d.local.trim().slice(0, 200),
    observacao: d.observacao.trim().slice(0, 2000),
    autor: autor.trim().toLowerCase(),
    avisos: normalizarAvisos(d.avisos),
    tipo: "evento",
    ...marcadorDoEvento(d.marcador ?? "", marcadores),
  };
}

/** Marcador escolhido → o que vai gravado no evento (id e cor no Google). Desconhecido = sem marcador. */
function marcadorDoEvento(id: string, marcadores: Marcador[]): { marcador: string; corGoogle: string } {
  const m = marcadores.find((x) => x.id === id);
  return m ? { marcador: m.id, corGoogle: corDoMarcador(m.cor)!.google } : { marcador: "", corGoogle: "" };
}

// ---------- lembretes já enviados ----------

/** O que já foi avisado (para não repetir a cada passada do despertador). */
export const ABA_LEMBRETES: DefinicaoAba = {
  nome: "Lembretes enviados",
  colunas: ["id", "chave", "quando"],
};

export async function lerEnviados(planilha: AcessoPlanilha): Promise<Set<string>> {
  return new Set((await planilha.listar(ABA_LEMBRETES)).map((r) => r.chave));
}

/** Evento marcado pelo app: já foi avisado na hora, o despertador não precisa avisar de novo. */
export async function marcarEventoComoAvisado(planilha: AcessoPlanilha, idBase: string, agora: Date): Promise<void> {
  await planilha.adicionar(ABA_LEMBRETES, { chave: `novo:${idBase}`, quando: agora.toISOString() });
}

// ---------- medicação ----------

export const ABA_MEDICACAO: DefinicaoAba = {
  nome: "Medicação",
  colunas: ["id", "nome", "intervalo_dias", "horario", "primeira_dose", "evento_id"],
};

export const ABA_DOSES: DefinicaoAba = {
  nome: "Doses",
  colunas: ["id", "data", "registrado_por", "registrado_em"],
};

export interface Medicacao {
  id: string;
  nome: string;
  intervaloDias: number;
  /** Horário do lembrete ("HH:MM"). */
  horario: string;
  /** Data da dose de referência quando ainda não há nenhuma registrada. */
  primeiraDose: string;
  /** Evento que se repete na agenda do Google (aparece no celular). */
  eventoId: string;
}

export interface Dose {
  id: string;
  data: string;
  registradoPor: string;
  registradoEm: string;
}

export async function lerMedicacao(planilha: AcessoPlanilha): Promise<Medicacao | null> {
  const r = (await planilha.listar(ABA_MEDICACAO))[0];
  if (!r) return null;
  return {
    id: r.id,
    nome: r.nome || "Medicação",
    intervaloDias: Math.max(1, Number(r.intervalo_dias) || 14),
    horario: HORA.test(r.horario) ? r.horario : "09:00",
    primeiraDose: r.primeira_dose,
    eventoId: r.evento_id,
  };
}

/** Mais recente primeiro. */
export async function listarDoses(planilha: AcessoPlanilha): Promise<Dose[]> {
  return (await planilha.listar(ABA_DOSES))
    .map((r) => ({ id: r.id, data: r.data, registradoPor: r.registrado_por, registradoEm: r.registrado_em }))
    .filter((d) => DATA.test(d.data))
    .sort((a, b) => b.data.localeCompare(a.data) || b.registradoEm.localeCompare(a.registradoEm));
}

/** Próxima dose = última dose tomada + intervalo (sem nenhuma: a data de referência). */
export function proximaDose(m: Pick<Medicacao, "intervaloDias" | "primeiraDose">, doses: Pick<Dose, "data">[]): string {
  const ultima = doses.reduce((max, d) => (d.data > max ? d.data : max), "");
  return ultima ? somarDias(ultima, m.intervaloDias) : m.primeiraDose;
}

export interface EstadoMedicacao {
  proxima: string;
  /** Dias até a próxima dose (0 = hoje; negativo = atrasada há N dias). */
  diasAte: number;
  ultima: Dose | null;
}

export function estadoMedicacao(m: Medicacao, doses: Dose[], hoje: string): EstadoMedicacao {
  const proxima = proximaDose(m, doses);
  const diasAte = Math.round((Date.parse(`${proxima}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`)) / 86_400_000);
  return { proxima, diasAte, ultima: doses[0] ?? null };
}

export interface DadosMedicacao {
  nome: string;
  intervaloDias: number;
  horario: string;
  primeiraDose: string;
}

function validarMedicacao(d: DadosMedicacao): DadosMedicacao {
  const nome = d.nome.trim() || "Medicação";
  const intervaloDias = Math.trunc(d.intervaloDias);
  if (!(intervaloDias >= 1 && intervaloDias <= 365)) throw new Error("O intervalo precisa ser de 1 a 365 dias.");
  if (!HORA.test(d.horario)) throw new Error("Informe o horário do lembrete.");
  if (!DATA.test(d.primeiraDose)) throw new Error("Informe a data da última dose (ou da próxima).");
  return { nome: nome.slice(0, 100), intervaloDias, horario: d.horario, primeiraDose: d.primeiraDose };
}

/** Deixa o evento que se repete no Google igual à medicação (começa na próxima dose). */
async function sincronizarEventoMedicacao(
  planilha: AcessoPlanilha,
  agenda: AcessoAgenda,
  m: Medicacao,
  doses: Dose[],
  autor: string,
): Promise<void> {
  const evento: NovoEvento = {
    titulo: `💊 ${m.nome}`,
    data: proximaDose(m, doses),
    inicio: m.horario,
    autor,
    avisos: [], // os lembretes da medicação são do próprio app (com o aviso de atraso)
    tipo: "medicacao",
    repetirACadaDias: m.intervaloDias,
    observacao: "Controle da medicação no app do casamento. Depois de tomar, registre na Agenda do app.",
  };
  if (m.eventoId) {
    try {
      await agenda.atualizar(m.eventoId, evento);
      return;
    } catch {
      // apagado no celular: cria de novo
    }
  }
  const criado = await agenda.criar(evento);
  await planilha.atualizar(ABA_MEDICACAO, m.id, { evento_id: criado.idBase });
  await marcarEventoComoAvisado(planilha, criado.idBase, new Date());
}

export async function salvarMedicacao(
  planilha: AcessoPlanilha,
  agenda: AcessoAgenda,
  dados: DadosMedicacao,
  autor: string,
): Promise<Medicacao> {
  const d = validarMedicacao(dados);
  const linha = {
    nome: d.nome,
    intervalo_dias: String(d.intervaloDias),
    horario: d.horario,
    primeira_dose: d.primeiraDose,
  };
  const atual = await lerMedicacao(planilha);
  if (atual) await planilha.atualizar(ABA_MEDICACAO, atual.id, linha);
  else await planilha.adicionar(ABA_MEDICACAO, { ...linha, evento_id: "" });
  const m = (await lerMedicacao(planilha))!;
  // A data informada vale como referência só quando ainda não há dose registrada.
  await sincronizarEventoMedicacao(planilha, agenda, m, await listarDoses(planilha), autor);
  return (await lerMedicacao(planilha))!;
}

export async function registrarDose(
  planilha: AcessoPlanilha,
  agenda: AcessoAgenda,
  data: string,
  autor: string,
  agora: Date,
): Promise<string> {
  const m = await lerMedicacao(planilha);
  if (!m) throw new Error("Configure a medicação primeiro.");
  if (!DATA.test(data)) throw new Error("Escolha o dia em que tomou.");
  if (data > hojeIso(agora)) throw new Error("Não dá para registrar uma dose no futuro.");
  await planilha.adicionar(ABA_DOSES, { data, registrado_por: autor.toLowerCase(), registrado_em: agora.toISOString() });
  const doses = await listarDoses(planilha);
  await sincronizarEventoMedicacao(planilha, agenda, m, doses, autor);
  return proximaDose(m, doses);
}

export async function excluirDose(planilha: AcessoPlanilha, agenda: AcessoAgenda, id: string, autor: string): Promise<void> {
  await planilha.excluir(ABA_DOSES, id);
  const m = await lerMedicacao(planilha);
  if (m) await sincronizarEventoMedicacao(planilha, agenda, m, await listarDoses(planilha), autor);
}

// ---------- o despertador (roda a cada 5 minutos) ----------

/** Aviso que passou da hora há mais que isso não é mais enviado (o despertador ficou parado). */
const JANELA_MS = 6 * 60 * 60 * 1000;

function textoDoLembrete(e: EventoAgenda, agora: number): string {
  const hoje = hojeIso(new Date(agora));
  const hora = e.inicio ? ` às ${e.inicio}` : "";
  let quando: string;
  if (e.data === hoje) quando = e.inicio ? `hoje${hora}` : "hoje";
  else if (e.data === somarDias(hoje, 1)) quando = `amanhã${hora}`;
  else {
    const dias = Math.round((Date.parse(`${e.data}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`)) / 86_400_000);
    quando = `em ${dias} dias (${diaCurto(e.data)}${hora})`;
  }
  return `${e.titulo}: ${quando}.${e.local ? ` Local: ${e.local}.` : ""}`;
}

export interface ResultadoLembretes {
  novos: number;
  lembretes: number;
  medicacao: number;
}

/**
 * Uma passada do despertador:
 * 1. evento marcado direto no celular → avisa a outra pessoa ("Sophia marcou um evento…");
 * 2. avisos dos eventos que chegaram na hora (para os dois);
 * 3. medicação: lembrete no dia da dose e, enquanto ninguém registrar, um por dia de atraso.
 *
 * Na primeira passada, os eventos que já existiam não viram "novos" (senão chegaria um aviso para cada).
 */
export async function processarLembretes(
  planilha: AcessoPlanilha,
  agenda: AcessoAgenda,
  agora: Date,
  enviar: Enviador,
): Promise<ResultadoLembretes> {
  const ms = agora.getTime();
  const hoje = hojeIso(agora);
  const enviados = await lerEnviados(planilha);
  const novasChaves = new Set<string>();
  const marcar = (chave: string) => {
    if (!enviados.has(chave)) novasChaves.add(chave);
  };
  const resultado: ResultadoLembretes = { novos: 0, lembretes: 0, medicacao: 0 };

  const eventos = await agenda.listar(somarDias(hoje, -1), somarDias(hoje, 70));

  // 1. Eventos novos marcados fora do app.
  const iniciada = enviados.has("agenda:iniciada");
  for (const e of eventos) {
    if (e.tipo !== "evento") continue;
    const chave = `novo:${e.idBase}`;
    if (enviados.has(chave) || novasChaves.has(chave)) continue;
    marcar(chave);
    if (!iniciada || !e.autor || e.data < hoje) continue;
    const atividade = await registrarAtividade(planilha, {
      quando: agora.toISOString(),
      autor: e.autor,
      mensagem: `marcou um evento: ${e.titulo}, ${descreverQuando(e)}`,
      link: `${LINK_AGENDA}?dia=${e.data}`,
    });
    await notificarOutros(planilha, atividade, enviar);
    resultado.novos++;
  }
  if (!iniciada) marcar("agenda:iniciada");

  // 2. Avisos antes dos eventos (se vários venceram juntos, manda só o mais perto do evento).
  const envios: ConteudoNotificacao[] = [];
  for (const e of eventos) {
    if (e.tipo !== "evento") continue;
    const momento = momentoDoEvento(e);
    let devido: number | null = null;
    for (const minutos of e.avisos ?? AVISO_PADRAO) {
      const chave = `ev:${e.id}:${e.data}T${e.inicio}:${minutos}`;
      const quando = momento - minutos * 60_000;
      if (quando > ms || enviados.has(chave)) continue;
      marcar(chave);
      if (ms - quando <= JANELA_MS && (devido === null || minutos < devido)) devido = minutos;
    }
    if (devido !== null) {
      envios.push({
        titulo: devido === 0 ? "Agenda S&P · agora" : "Agenda S&P · lembrete",
        texto: textoDoLembrete(e, ms),
        link: `${LINK_AGENDA}?dia=${e.data}`,
        etiqueta: `lembrete:${e.id}`,
      });
      resultado.lembretes++;
    }
  }

  // 3. Medicação.
  const m = await lerMedicacao(planilha);
  if (m) {
    const proxima = proximaDose(m, await listarDoses(planilha));
    let ultimo: { dia: string; atraso: number } | null = null;
    for (let atraso = 0; atraso <= 60; atraso++) {
      const dia = somarDias(proxima, atraso);
      if (dia > hoje) break;
      const chave = `med:${proxima}:${dia}`;
      if (Date.parse(`${dia}T${m.horario}:00-03:00`) > ms || enviados.has(chave)) continue;
      marcar(chave);
      ultimo = { dia, atraso };
    }
    if (ultimo) {
      envios.push({
        titulo: ultimo.atraso === 0 ? `💊 Hoje é dia da ${m.nome}` : `💊 ${m.nome} atrasada`,
        texto:
          ultimo.atraso === 0
            ? "Depois de tomar, toque aqui e registre em \"Tomei\"."
            : `Atrasada ${ultimo.atraso === 1 ? "1 dia" : `${ultimo.atraso} dias`} (era ${diaCurto(proxima)}). Já tomou? Registre em "Tomei".`,
        link: `${LINK_AGENDA}#medicacao`,
        etiqueta: "medicacao",
      });
      resultado.medicacao++;
    }
  }

  // Grava antes de enviar: se o envio falhar no meio, ninguém recebe o mesmo aviso duas vezes.
  if (novasChaves.size > 0) {
    await planilha.adicionarVarios(
      ABA_LEMBRETES,
      [...novasChaves].map((chave) => ({ chave, quando: agora.toISOString() })),
    );
  }
  for (const conteudo of envios) await notificarTodos(planilha, conteudo, enviar);
  return resultado;
}
