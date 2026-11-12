import type { AcessoPlanilha, DefinicaoAba, Registro } from "@/lib/planilha/tipos";

/** Histórico do que cada um fez no app (aparece no sininho e vira notificação). */
export const ABA_ATIVIDADES: DefinicaoAba = {
  nome: "Atividades",
  colunas: ["id", "quando", "autor", "mensagem", "link"],
};

/** Aparelhos que aceitaram receber notificações (uma linha por aparelho). */
export const ABA_INSCRICOES: DefinicaoAba = {
  nome: "Notificações",
  colunas: ["id", "email", "endpoint", "p256dh", "auth", "criado_em", "aparelho"],
};

/** Nome curto de quem fez a ação. */
const NOMES: Record<string, string> = {
  "pedrosilv.leit@gmail.com": "Pedro",
  "somedeiros14@gmail.com": "Sophia",
};

const normalizarEmail = (email: string) => email.trim().toLowerCase();

export function nomeDaPessoa(email: string): string {
  const conhecido = NOMES[normalizarEmail(email)];
  if (conhecido) return conhecido;
  const antes = email.split("@")[0] ?? email;
  return antes.charAt(0).toUpperCase() + antes.slice(1);
}

export interface Atividade {
  id: string;
  /** Data e hora ISO (UTC). */
  quando: string;
  autor: string;
  /** Frase no passado, sem o nome: "adicionou o convidado Ana". */
  mensagem: string;
  /** Onde abrir ao tocar na notificação (caminho do app). */
  link: string;
}

export type NovaAtividade = Omit<Atividade, "id">;

function deRegistro(r: Registro): Atividade {
  return { id: r.id, quando: r.quando, autor: r.autor, mensagem: r.mensagem, link: r.link || "/" };
}

export async function registrarAtividade(planilha: AcessoPlanilha, a: NovaAtividade): Promise<Atividade> {
  const link = a.link.startsWith("/") ? a.link : "/";
  return deRegistro(
    await planilha.adicionar(ABA_ATIVIDADES, {
      quando: a.quando,
      autor: normalizarEmail(a.autor),
      mensagem: a.mensagem.trim(),
      link,
    }),
  );
}

/** Mais recentes primeiro. */
export async function listarAtividades(planilha: AcessoPlanilha, limite = 60): Promise<Atividade[]> {
  return (await planilha.listar(ABA_ATIVIDADES))
    .map(deRegistro)
    .sort((a, b) => b.quando.localeCompare(a.quando))
    .slice(0, limite);
}

// ---------- notificações ----------

export interface Inscricao {
  id: string;
  email: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface DadosInscricao {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/** Guarda (ou atualiza) o aparelho de alguém. O mesmo aparelho não é duplicado. */
export async function salvarInscricao(
  planilha: AcessoPlanilha,
  email: string,
  dados: DadosInscricao,
  agora: string,
  aparelho = "",
): Promise<void> {
  if (!dados.endpoint?.startsWith("https://") || !dados.keys?.p256dh || !dados.keys?.auth) {
    throw new Error("Inscrição de notificação inválida.");
  }
  const linha = {
    email: normalizarEmail(email),
    endpoint: dados.endpoint,
    p256dh: dados.keys.p256dh,
    auth: dados.keys.auth,
    criado_em: agora,
    aparelho: aparelho.slice(0, 120),
  };
  const existente = (await planilha.listar(ABA_INSCRICOES)).find((r) => r.endpoint === dados.endpoint);
  if (existente) await planilha.atualizar(ABA_INSCRICOES, existente.id, linha);
  else await planilha.adicionar(ABA_INSCRICOES, linha);
}

export async function removerInscricao(planilha: AcessoPlanilha, endpoint: string): Promise<void> {
  const existente = (await planilha.listar(ABA_INSCRICOES)).find((r) => r.endpoint === endpoint);
  if (existente) await planilha.excluir(ABA_INSCRICOES, existente.id);
}

export async function listarInscricoes(planilha: AcessoPlanilha): Promise<Inscricao[]> {
  return (await planilha.listar(ABA_INSCRICOES)).map((r) => ({
    id: r.id,
    email: r.email,
    endpoint: r.endpoint,
    p256dh: r.p256dh,
    auth: r.auth,
  }));
}

/** O que aparece na notificação. */
export interface ConteudoNotificacao {
  titulo: string;
  texto: string;
  link: string;
  /**
   * Notificações com a mesma etiqueta se substituem em vez de empilhar. Usa o link: várias
   * mudanças seguidas na mesma tela (ex.: reordenar o cortejo) viram uma notificação só.
   */
  etiqueta: string;
}

export function montarNotificacao(a: Atividade): ConteudoNotificacao {
  return {
    titulo: "Casamento S&P",
    texto: `${nomeDaPessoa(a.autor)} ${a.mensagem}. Toque para ver.`,
    link: a.link,
    etiqueta: a.link,
  };
}

/** Envia para um aparelho. Devolve `expirada: true` se o aparelho não aceita mais (deve ser apagado). */
export type Enviador = (inscricao: Inscricao, conteudo: ConteudoNotificacao) => Promise<{ expirada: boolean }>;

/**
 * Avisa os OUTROS (todos os aparelhos de quem não é o autor). Aparelhos expirados são apagados.
 * Uma falha num aparelho não impede os outros.
 */
export async function notificarOutros(
  planilha: AcessoPlanilha,
  atividade: Atividade,
  enviar: Enviador,
): Promise<{ enviadas: number; falhas: number; removidas: number }> {
  const destino = (await listarInscricoes(planilha)).filter(
    (i) => normalizarEmail(i.email) !== normalizarEmail(atividade.autor),
  );
  return enviarPara(planilha, destino, montarNotificacao(atividade), enviar);
}

/** Envia para todos os aparelhos dos dois (lembretes da agenda e da medicação). */
export async function notificarTodos(planilha: AcessoPlanilha, conteudo: ConteudoNotificacao, enviar: Enviador) {
  return enviarPara(planilha, await listarInscricoes(planilha), conteudo, enviar);
}

/** Envia para os aparelhos da própria pessoa (botão "enviar teste"). */
export async function notificarProprios(
  planilha: AcessoPlanilha,
  email: string,
  conteudo: ConteudoNotificacao,
  enviar: Enviador,
) {
  const destino = (await listarInscricoes(planilha)).filter(
    (i) => normalizarEmail(i.email) === normalizarEmail(email),
  );
  return enviarPara(planilha, destino, conteudo, enviar);
}

async function enviarPara(
  planilha: AcessoPlanilha,
  destino: Inscricao[],
  conteudo: ConteudoNotificacao,
  enviar: Enviador,
) {
  let enviadas = 0;
  let falhas = 0;
  let removidas = 0;
  for (const inscricao of destino) {
    try {
      const { expirada } = await enviar(inscricao, conteudo);
      if (expirada) {
        await planilha.excluir(ABA_INSCRICOES, inscricao.id);
        removidas++;
      } else {
        enviadas++;
      }
    } catch {
      falhas++;
    }
  }
  return { enviadas, falhas, removidas };
}
