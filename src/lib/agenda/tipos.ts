/**
 * Acesso à agenda do casal: o único ponto do sistema que conversa com o Google Agenda.
 *
 * Datas e horas são sempre do fuso de São Paulo, como aparecem na tela:
 * `data` "2026-11-20", `inicio` "20:00". Evento de dia inteiro tem `inicio` vazio.
 */

export type TipoEvento = "evento" | "medicacao";

export interface EventoAgenda {
  /** Id da ocorrência (num evento que se repete, cada dia tem o seu). */
  id: string;
  /** Id do evento "pai" quando ele se repete; senão, o próprio id. */
  idBase: string;
  titulo: string;
  /** Primeiro dia (AAAA-MM-DD). */
  data: string;
  /** Último dia (AAAA-MM-DD, inclusive). Igual a `data` no evento de um dia. */
  dataFim: string;
  /** "HH:MM" ou vazio (dia inteiro). */
  inicio: string;
  /** "HH:MM" ou vazio. */
  fim: string;
  local: string;
  observacao: string;
  /** E-mail de quem marcou (pelo app ou pelo celular). */
  autor: string;
  /** Minutos antes do evento para avisar. `null` = aviso padrão (evento marcado fora do app). */
  avisos: number[] | null;
  tipo: TipoEvento;
  /** Id do marcador de cor escolhido (vazio = cor de quem marcou). */
  marcador: string;
  /** O evento se repete (ex.: marcado no celular como "toda semana"). */
  repete: boolean;
}

export interface NovoEvento {
  titulo: string;
  data: string;
  dataFim?: string;
  inicio?: string;
  fim?: string;
  local?: string;
  observacao?: string;
  autor: string;
  avisos: number[];
  tipo?: TipoEvento;
  /** Id do marcador de cor (vazio = cor de quem marcou). */
  marcador?: string;
  /** Cor do evento no Google Agenda ("1" a "11"); vazio = cor da agenda. */
  corGoogle?: string;
  /** Repetir a cada N dias, sem fim (usado na medicação). */
  repetirACadaDias?: number;
}

export interface AcessoAgenda {
  /** Eventos que acontecem entre as duas datas (inclusive), com as repetições já abertas. */
  listar(de: string, ate: string): Promise<EventoAgenda[]>;
  criar(evento: NovoEvento): Promise<EventoAgenda>;
  /** Atualiza a ocorrência (ou o evento inteiro, se for o id base). */
  atualizar(id: string, evento: NovoEvento): Promise<EventoAgenda>;
  excluir(id: string): Promise<void>;
}
