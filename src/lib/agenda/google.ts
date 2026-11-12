import { JWT } from "google-auth-library";
import { somarDias } from "@/modulos/casal-calculo";
import type { AcessoAgenda, EventoAgenda, NovoEvento, TipoEvento } from "./tipos";

const API = "https://www.googleapis.com/calendar/v3/calendars";
const FUSO = "America/Sao_Paulo";
/** O Brasil não tem mais horário de verão: São Paulo é sempre UTC−3. */
const DESLOCAMENTO_MS = 3 * 60 * 60 * 1000;

type Metodo = "GET" | "POST" | "PATCH" | "DELETE";
/** Chamada HTTP à API (trocável nos testes). Erros trazem `status` como no gaxios. */
export type TransporteAgenda = (url: string, metodo: Metodo, corpo?: unknown, params?: Record<string, string>) => Promise<unknown>;

interface Momento {
  date?: string | null;
  dateTime?: string | null;
  timeZone?: string;
}

interface ItemGoogle {
  id: string;
  status?: string;
  summary?: string;
  location?: string;
  description?: string;
  start?: Momento;
  end?: Momento;
  recurringEventId?: string;
  recurrence?: string[];
  colorId?: string;
  creator?: { email?: string };
  organizer?: { email?: string };
  extendedProperties?: { private?: Record<string, string> };
}

/** "2026-11-20T23:00:00Z" → { data: "2026-11-20", hora: "20:00" } no horário de São Paulo. */
function paraLocal(dateTime: string): { data: string; hora: string } {
  const local = new Date(Date.parse(dateTime) - DESLOCAMENTO_MS).toISOString();
  return { data: local.slice(0, 10), hora: local.slice(11, 16) };
}

function somarUmaHora(data: string, hora: string): { data: string; hora: string } {
  return paraLocal(new Date(Date.parse(`${data}T${hora}:00-03:00`) + 3_600_000).toISOString());
}

export function deGoogle(item: ItemGoogle, emailDoApp = ""): EventoAgenda {
  const priv = item.extendedProperties?.private ?? {};
  let data = "";
  let dataFim = "";
  let inicio = "";
  let fim = "";
  if (item.start?.date) {
    data = item.start.date;
    // No Google, o fim do dia inteiro é exclusivo (o dia seguinte).
    dataFim = item.end?.date ? somarDias(item.end.date, -1) : data;
  } else if (item.start?.dateTime) {
    const i = paraLocal(item.start.dateTime);
    const f = item.end?.dateTime ? paraLocal(item.end.dateTime) : i;
    data = i.data;
    inicio = i.hora;
    fim = f.hora;
    dataFim = f.hora === "00:00" && f.data > i.data ? somarDias(f.data, -1) : f.data;
  }
  if (dataFim < data) dataFim = data;
  const avisosTexto = priv.casal_avisos;
  // Ausente = marcado fora do app (aviso padrão); vazio = "Sem aviso".
  const avisos =
    avisosTexto === undefined
      ? null
      : avisosTexto
          .split(",")
          .filter((m) => m.trim() !== "")
          .map((m) => Number(m))
          .filter((m) => Number.isFinite(m) && m >= 0);
  // Quem marcou: o app grava o e-mail; no celular, quem criou é a própria conta Google da pessoa.
  const criador = item.creator?.email ?? "";
  const autor = priv.casal_autor || (criador && criador !== emailDoApp ? criador : "");
  return {
    id: item.id,
    idBase: item.recurringEventId ?? item.id,
    titulo: item.summary?.trim() || "(sem título)",
    data,
    dataFim,
    inicio,
    fim,
    local: item.location ?? "",
    observacao: item.description ?? "",
    autor: autor.toLowerCase(),
    avisos,
    tipo: (priv.casal_tipo as TipoEvento) === "medicacao" ? "medicacao" : "evento",
    marcador: priv.casal_marcador ?? "",
    repete: Boolean(item.recurringEventId || item.recurrence?.length),
  };
}

export function paraGoogle(e: NovoEvento): Record<string, unknown> {
  const dataFim = e.dataFim && e.dataFim > e.data ? e.dataFim : e.data;
  let start: Momento;
  let end: Momento;
  if (!e.inicio) {
    start = { date: e.data, dateTime: null };
    end = { date: somarDias(dataFim, 1), dateTime: null };
  } else {
    const termino = e.fim && (dataFim > e.data || e.fim > e.inicio) ? { data: dataFim, hora: e.fim } : somarUmaHora(e.data, e.inicio);
    start = { dateTime: `${e.data}T${e.inicio}:00-03:00`, timeZone: FUSO, date: null };
    end = { dateTime: `${termino.data}T${termino.hora}:00-03:00`, timeZone: FUSO, date: null };
  }
  return {
    summary: e.titulo,
    location: e.local ?? "",
    description: e.observacao ?? "",
    start,
    end,
    extendedProperties: {
      private: {
        casal_autor: e.autor,
        casal_avisos: e.avisos.join(","),
        casal_tipo: e.tipo ?? "evento",
        casal_marcador: e.marcador ?? "",
      },
    },
    // null tira a cor (volta à cor da agenda) ao editar.
    colorId: e.corGoogle || null,
    ...(e.repetirACadaDias ? { recurrence: [`RRULE:FREQ=DAILY;INTERVAL=${e.repetirACadaDias}`] } : {}),
  };
}

function traduzirErro(erro: unknown): Error {
  const status = (erro as { status?: number; response?: { status?: number } }).status ?? (erro as { response?: { status?: number } }).response?.status;
  if (status === 404) return new Error("Evento ou agenda não encontrados. Confira o GOOGLE_AGENDA_ID.");
  if (status === 403) return new Error("O app não tem permissão na agenda do casal. Compartilhe a agenda com a conta de serviço (\"Fazer alterações nos eventos\").");
  return erro instanceof Error ? erro : new Error("Falha ao falar com o Google Agenda.");
}

/** Google Agenda, pela mesma conta de serviço da planilha (a agenda precisa estar compartilhada com ela). */
export class AgendaGoogle implements AcessoAgenda {
  private transporte: TransporteAgenda;

  constructor(
    private readonly agendaId: string,
    private readonly credenciais: { email: string; chavePrivada: string },
    transporte?: TransporteAgenda,
  ) {
    if (transporte) {
      this.transporte = transporte;
    } else {
      const cliente = new JWT({
        email: credenciais.email,
        key: credenciais.chavePrivada,
        scopes: ["https://www.googleapis.com/auth/calendar.events"],
      });
      this.transporte = async (url, method, data, params) => (await cliente.request({ url, method, data, params })).data;
    }
  }

  private url(id?: string) {
    return `${API}/${encodeURIComponent(this.agendaId)}/events${id ? `/${encodeURIComponent(id)}` : ""}`;
  }

  private async chamar(url: string, metodo: Metodo, corpo?: unknown, params?: Record<string, string>) {
    try {
      return await this.transporte(url, metodo, corpo, params);
    } catch (erro) {
      throw traduzirErro(erro);
    }
  }

  async listar(de: string, ate: string): Promise<EventoAgenda[]> {
    const itens: ItemGoogle[] = [];
    let pagina: string | undefined;
    do {
      const r = (await this.chamar(this.url(), "GET", undefined, {
        timeMin: `${de}T00:00:00-03:00`,
        timeMax: `${somarDias(ate, 1)}T00:00:00-03:00`,
        singleEvents: "true",
        orderBy: "startTime",
        maxResults: "2500",
        ...(pagina ? { pageToken: pagina } : {}),
      })) as { items?: ItemGoogle[]; nextPageToken?: string };
      itens.push(...(r.items ?? []));
      pagina = r.nextPageToken;
    } while (pagina);
    return itens
      .filter((i) => i.status !== "cancelled")
      .map((i) => deGoogle(i, this.credenciais.email))
      .sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio));
  }

  async criar(evento: NovoEvento): Promise<EventoAgenda> {
    return deGoogle((await this.chamar(this.url(), "POST", paraGoogle(evento))) as ItemGoogle, this.credenciais.email);
  }

  async atualizar(id: string, evento: NovoEvento): Promise<EventoAgenda> {
    return deGoogle((await this.chamar(this.url(id), "PATCH", paraGoogle(evento))) as ItemGoogle, this.credenciais.email);
  }

  async excluir(id: string): Promise<void> {
    try {
      await this.transporte(this.url(id), "DELETE");
    } catch (erro) {
      const status = (erro as { status?: number }).status ?? (erro as { response?: { status?: number } }).response?.status;
      if (status === 404 || status === 410) return; // já tinha sido apagado
      throw traduzirErro(erro);
    }
  }
}
