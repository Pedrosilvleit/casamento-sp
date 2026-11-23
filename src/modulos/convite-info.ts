import { DATA_CASAMENTO, HORA_CASAMENTO } from "./inicio";

/*
 * Textos do site do convite, num lugar só: o convite, a mensagem do casal e a confirmação de presença.
 * Trechos marcados com "A CONFIRMAR" ainda dependem do Pedro e da Sophia.
 */

export const CONVITE = {
  /** Ordem do convite: Pedro & Sophia (como o logo P&S). */
  noivos: { ele: "Pedro", ela: "Sophia" },
  data: DATA_CASAMENTO,
  hora: HORA_CASAMENTO,
  /** Frase do convite. */
  chamada: "Com alegria, convidamos você para celebrar o nosso casamento",
  /** Lugar que vai no "Adicionar à agenda". */
  local: "Casa Helenya", // A CONFIRMAR
  /** Data-limite para responder (ISO). */
  prazoResposta: "2027-06-25", // A CONFIRMAR
  /** Mensagem do casal (segunda página), um item por parágrafo. Assinada "Com carinho, Pedro & Sophia". */
  mensagem: [
    "Nossa história é feita de amor, cumplicidade, sonhos e muitos momentos especiais que nos trouxeram até aqui. E agora, estamos prestes a viver um dos capítulos mais felizes das nossas vidas!",
    "É com o coração cheio de alegria e gratidão que queremos celebrar esse dia tão especial ao lado de pessoas que fazem parte da nossa história e que tornam nossa caminhada ainda mais bonita.",
    "Ter vocês conosco tornará esse momento ainda mais inesquecível. Mal podemos esperar para compartilhar essa felicidade!",
  ],
  /**
   * Foto do casal ao lado da mensagem (em public/convite). A CONFIRMAR: foto do pré-wedding.
   * Enquanto for null, o arco mostra o papel do convite com o logo P&S.
   */
  fotoCasal: null as string | null,
  /** Página da contagem regressiva: título, parágrafos e a frase final (em caligrafia). */
  contagem: {
    titulo: "O grande dia está chegando!",
    paragrafos: [
      "Cada segundo nos aproxima de um dos momentos mais especiais das nossas vidas. A ansiedade e a felicidade só aumentam enquanto contamos os dias para dizer o nosso tão esperado “sim”!",
      "Estamos preparando tudo com muito amor para viver esse sonho ao lado de pessoas tão especiais.",
    ],
    fecho: "Falta pouco para o nosso para sempre!",
  },
} as const;

/** Link "Adicionar ao Google Agenda" com o casamento (4 horas, a partir do horário de Brasília). */
export function linkAgenda(): string {
  const inicio = new Date(`${CONVITE.data}T${CONVITE.hora}:00-03:00`);
  const fim = new Date(inicio.getTime() + 4 * 60 * 60 * 1000);
  const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: "Casamento Pedro & Sophia",
    dates: `${utc(inicio)}/${utc(fim)}`,
    location: CONVITE.local,
    details: "Mal podemos esperar para celebrar com você.",
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}
