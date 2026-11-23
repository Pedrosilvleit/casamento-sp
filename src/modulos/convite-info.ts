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
  /** Nome do lugar: vai na página do local e no "Adicionar à agenda". */
  local: "Casa Helenya", // A CONFIRMAR
  /** Endereço do local, uma linha por item (página do local e links do Maps e do Waze). */
  endereco: ["Av. Paes de Barros, 3670", "Vila Prudente, São Paulo – SP"] as readonly string[], // A CONFIRMAR (achado no Google Maps)
  /** Data-limite para responder (ISO). */
  prazoResposta: "2027-06-25", // A CONFIRMAR
  /** Mensagem do casal (segunda página), um item por parágrafo. Assinada "Com carinho, Pedro & Sophia". */
  mensagem: [
    "Nossa história é feita de amor, cumplicidade, sonhos e muitos momentos especiais que nos trouxeram até aqui. E agora, estamos prestes a viver um dos capítulos mais felizes das nossas vidas!",
    "É com o coração cheio de alegria e gratidão que queremos celebrar esse dia tão especial ao lado de pessoas que fazem parte da nossa história e que tornam nossa caminhada ainda mais bonita.",
    "Ter vocês conosco tornará esse momento ainda mais inesquecível. Mal podemos esperar para compartilhar essa felicidade!",
  ],
  /**
   * Foto do casal no arco, ao lado da mensagem: referencia/site_casamento/foto_p2.jpg, recortada
   * em 4:5 no casal (public/convite/casal.webp). Com null, o arco mostra o papel com o logo P&S.
   */
  fotoCasal: "/convite/casal.webp" as string | null,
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

/** O que os mapas procuram: o nome do local e o endereço, quando houver. */
export function buscaDoLocal(): string {
  return [CONVITE.local, ...CONVITE.endereco].join(", ");
}

/** Abre o local no Google Maps (no celular, no app, se estiver instalado). */
export function linkGoogleMaps(): string {
  return `https://www.google.com/maps/search/?api=1&${new URLSearchParams({ query: buscaDoLocal() })}`;
}

/** Abre o Waze já com a rota até o local. */
export function linkWaze(): string {
  return `https://waze.com/ul?${new URLSearchParams({ q: buscaDoLocal(), navigate: "yes" })}`;
}

/** Mapa do Google embutido na página (não precisa de chave). */
export function linkMapaEmbutido(): string {
  return `https://www.google.com/maps?${new URLSearchParams({ q: buscaDoLocal(), output: "embed" })}`;
}

/** Link "Adicionar ao Google Agenda" com o casamento (4 horas, a partir do horário de Brasília). */
export function linkAgenda(): string {
  const inicio = new Date(`${CONVITE.data}T${CONVITE.hora}:00-03:00`);
  const fim = new Date(inicio.getTime() + 4 * 60 * 60 * 1000);
  const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: "Casamento Pedro & Sophia",
    dates: `${utc(inicio)}/${utc(fim)}`,
    location: buscaDoLocal(),
    details: "Mal podemos esperar para celebrar com você.",
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}
