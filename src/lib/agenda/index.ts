import "server-only";
import { AgendaGoogle } from "./google";
import { AgendaEmMemoria } from "./memoria";
import type { AcessoAgenda } from "./tipos";

export * from "./tipos";

const global = globalThis as unknown as {
  __agenda?: { chave: string; acesso: AcessoAgenda };
};

/** A agenda do Google está ligada (GOOGLE_AGENDA_ID configurado e planilha de verdade). */
export function agendaConectada(): boolean {
  return process.env.PLANILHA_MODO !== "memoria" && Boolean(process.env.GOOGLE_AGENDA_ID);
}

/**
 * Devolve o acesso à agenda do casal:
 * - GOOGLE_AGENDA_ID configurado → Google Agenda (mesma conta de serviço da planilha);
 * - sem ele (ou PLANILHA_MODO=memoria) → agenda falsa em memória, só para desenvolver.
 */
export function obterAgenda(): AcessoAgenda {
  const conectada = agendaConectada();
  const chave = conectada ? `google:${process.env.GOOGLE_AGENDA_ID}` : "memoria";
  if (global.__agenda?.chave !== chave) {
    global.__agenda = {
      chave,
      acesso: conectada
        ? new AgendaGoogle(process.env.GOOGLE_AGENDA_ID!, {
            email: process.env.GOOGLE_CONTA_SERVICO_EMAIL ?? "",
            chavePrivada: (process.env.GOOGLE_CONTA_SERVICO_CHAVE ?? "").replace(/\\n/g, "\n"),
          })
        : new AgendaEmMemoria(),
    };
  }
  return global.__agenda.acesso;
}
