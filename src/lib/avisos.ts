import "server-only";
import { after } from "next/server";
import webpush from "web-push";
import { obterPlanilha } from "@/lib/planilha";
import {
  notificarOutros,
  notificarProprios,
  registrarAtividade,
  type ConteudoNotificacao,
  type Enviador,
} from "@/modulos/atividades";

/** As notificações só funcionam com as chaves VAPID configuradas (ver .env.example). */
export function notificacoesConfiguradas(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_CHAVE_PUBLICA && process.env.VAPID_CHAVE_PRIVADA);
}

let configurado = false;

/** Envia pelo Web Push. Aparelho que respondeu 404/410 não existe mais. */
export const enviarWebPush: Enviador = async (inscricao, conteudo) => {
  if (!configurado) {
    webpush.setVapidDetails(
      process.env.VAPID_CONTATO || "https://casamento-sp.vercel.app",
      process.env.NEXT_PUBLIC_VAPID_CHAVE_PUBLICA!,
      process.env.VAPID_CHAVE_PRIVADA!,
    );
    configurado = true;
  }
  try {
    await webpush.sendNotification(
      { endpoint: inscricao.endpoint, keys: { p256dh: inscricao.p256dh, auth: inscricao.auth } },
      JSON.stringify(conteudo),
      { TTL: 60 * 60 * 24, urgency: "normal" },
    );
    return { expirada: false };
  } catch (erro) {
    const status = (erro as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return { expirada: true };
    throw erro;
  }
};

/**
 * Registra o que alguém fez e avisa a outra pessoa. Roda depois da resposta (não atrasa a tela)
 * e nunca derruba a ação: qualquer erro aqui só vai para o log.
 *
 * `mensagem` é uma frase no passado, sem o nome: "adicionou o convidado Ana".
 */
export function avisar(autor: string, mensagem: string, link: string): void {
  after(async () => {
    try {
      const planilha = obterPlanilha();
      const atividade = await registrarAtividade(planilha, {
        quando: new Date().toISOString(),
        autor,
        mensagem,
        link,
      });
      if (notificacoesConfiguradas()) {
        const r = await notificarOutros(planilha, atividade, enviarWebPush);
        console.info(`Aviso "${mensagem}": ${r.enviadas} enviada(s), ${r.falhas} falha(s), ${r.removidas} aparelho(s) expirado(s)`);
      }
    } catch (erro) {
      console.error("Falha ao registrar/avisar atividade:", erro);
    }
  });
}

/** Notificação de teste para os aparelhos da própria pessoa. */
export async function enviarTeste(email: string) {
  if (!notificacoesConfiguradas()) throw new Error("As notificações ainda não foram configuradas no servidor.");
  const conteudo: ConteudoNotificacao = {
    titulo: "Casamento S&P",
    texto: "Tudo certo! As notificações estão ativas neste aparelho.",
    link: "/avisos",
    etiqueta: "teste",
  };
  return notificarProprios(obterPlanilha(), email, conteudo, enviarWebPush);
}
