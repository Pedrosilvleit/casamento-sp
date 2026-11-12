import type { EventoAgenda } from "@/lib/agenda/tipos";
import { corDoMarcador, pessoaDoEmail, type Marcador } from "@/modulos/agenda";

/** Cores fixas (não dá para escolher num marcador). */
export const COR_PESSOA = { pedro: "var(--salvia)", sophia: "var(--rose)", outro: "var(--texto-suave)" } as const;
export const COR_MEDICACAO = "var(--dourado)";

/** Cor do evento: a do marcador escolhido; sem marcador, a de quem marcou. */
export function corDoEvento(e: EventoAgenda, marcadores: Marcador[]): string {
  if (e.tipo === "medicacao") return COR_MEDICACAO;
  const m = marcadores.find((x) => x.id === e.marcador);
  return m ? corDoMarcador(m.cor)!.hex : COR_PESSOA[pessoaDoEmail(e.autor)];
}
