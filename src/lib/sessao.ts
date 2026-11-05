import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { emailAutorizado, lerEmailsAutorizados } from "./acesso";

/**
 * Garante que quem chama é o Pedro ou a Sophia. Usar no início de toda página
 * do painel e de toda ação do servidor. Devolve o e-mail do usuário logado.
 */
export async function exigirUsuario(): Promise<string> {
  const sessao = await auth();
  const email = sessao?.user?.email;
  if (!email) redirect("/entrar");
  if (!emailAutorizado(email, lerEmailsAutorizados(process.env.EMAILS_AUTORIZADOS))) {
    redirect("/acesso-negado");
  }
  return email.toLowerCase();
}
