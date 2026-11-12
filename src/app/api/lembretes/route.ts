import { timingSafeEqual } from "node:crypto";
import { obterAgenda } from "@/lib/agenda";
import { enviarWebPush, notificacoesConfiguradas } from "@/lib/avisos";
import { obterPlanilha } from "@/lib/planilha";
import { processarLembretes } from "@/modulos/agenda";

export const dynamic = "force-dynamic";

function autorizado(pedido: Request): boolean {
  const segredo = process.env.CRON_SEGREDO;
  if (!segredo) return false;
  const url = new URL(pedido.url);
  const recebido = pedido.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? url.searchParams.get("chave") ?? "";
  const a = Buffer.from(recebido);
  const b = Buffer.from(segredo);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Despertador da agenda: o cron-job.org chama este endereço a cada 5 minutos
 * (com `?chave=` ou `Authorization: Bearer` igual a CRON_SEGREDO).
 */
export async function GET(pedido: Request) {
  if (!autorizado(pedido)) return Response.json({ erro: "não autorizado" }, { status: 401 });
  if (!notificacoesConfiguradas()) return Response.json({ erro: "notificações não configuradas" }, { status: 503 });
  try {
    const r = await processarLembretes(obterPlanilha(), obterAgenda(), new Date(), enviarWebPush);
    if (r.novos || r.lembretes || r.medicacao) console.info("Despertador da agenda:", r);
    return Response.json({ ok: true, ...r });
  } catch (erro) {
    console.error("Despertador da agenda falhou:", erro);
    return Response.json({ erro: erro instanceof Error ? erro.message : "falha" }, { status: 500 });
  }
}
