import { somarDias } from "@/modulos/casal-calculo";
import type { AcessoAgenda, EventoAgenda, NovoEvento } from "./tipos";

interface Guardado extends Omit<NovoEvento, "avisos"> {
  id: string;
  /** `null` = marcado no celular (sem a escolha de aviso do app). */
  avisos: number[] | null;
}

const diasEntre = (de: string, ate: string) =>
  Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000);

/** Agenda falsa em memória, usada nos testes e no desenvolvimento sem o Google configurado. */
export class AgendaEmMemoria implements AcessoAgenda {
  private eventos = new Map<string, Guardado>();
  private proximo = 1;

  async listar(de: string, ate: string): Promise<EventoAgenda[]> {
    const saida: EventoAgenda[] = [];
    for (const g of this.eventos.values()) {
      const duracao = diasEntre(g.data, g.dataFim || g.data);
      const passo = g.repetirACadaDias && g.repetirACadaDias > 0 ? g.repetirACadaDias : 0;
      let n = 0;
      // Primeira ocorrência que ainda termina dentro do período.
      if (passo) n = Math.max(0, Math.ceil((diasEntre(g.data, de) - duracao) / passo));
      for (; ; n++) {
        const data = passo ? somarDias(g.data, n * passo) : g.data;
        if (data > ate) break;
        const dataFim = somarDias(data, duracao);
        if (dataFim >= de) {
          saida.push(this.paraEvento(g, passo ? `${g.id}_${data.replaceAll("-", "")}` : g.id, data, dataFim));
        }
        if (!passo) break;
      }
    }
    return saida.sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio));
  }

  async criar(evento: NovoEvento): Promise<EventoAgenda> {
    const id = `ev${this.proximo++}`;
    const g = { ...evento, id };
    this.eventos.set(id, g);
    return this.paraEvento(g, id, g.data, g.dataFim || g.data);
  }

  async atualizar(id: string, evento: NovoEvento): Promise<EventoAgenda> {
    const base = id.split("_")[0];
    if (!this.eventos.has(base)) throw new Error("Evento não encontrado na agenda.");
    const g = { ...evento, id: base };
    this.eventos.set(base, g);
    return this.paraEvento(g, base, g.data, g.dataFim || g.data);
  }

  async excluir(id: string): Promise<void> {
    this.eventos.delete(id.split("_")[0]);
  }

  /** Simula um evento marcado direto no celular (sem os dados que o app grava). */
  marcarPeloCelular(e: { titulo: string; data: string; inicio?: string; autor: string }): EventoAgenda {
    const id = `ev${this.proximo++}`;
    const g: Guardado = { id, titulo: e.titulo, data: e.data, inicio: e.inicio, autor: e.autor, avisos: null };
    this.eventos.set(id, g);
    return this.paraEvento(g, id, g.data, g.data);
  }

  private paraEvento(g: Guardado, id: string, data: string, dataFim: string): EventoAgenda {
    return {
      id,
      idBase: g.id,
      titulo: g.titulo,
      data,
      dataFim,
      inicio: g.inicio ?? "",
      fim: g.fim ?? "",
      local: g.local ?? "",
      observacao: g.observacao ?? "",
      autor: g.autor,
      avisos: g.avisos ?? null,
      tipo: g.tipo ?? "evento",
      marcador: g.marcador ?? "",
      repete: Boolean(g.repetirACadaDias),
    };
  }
}
