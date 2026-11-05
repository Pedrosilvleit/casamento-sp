/**
 * Lista de e-mails autorizados a entrar no painel.
 * Vem da variável EMAILS_AUTORIZADOS, separada por vírgulas.
 */
export function lerEmailsAutorizados(variavel: string | undefined): string[] {
  return (variavel ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function emailAutorizado(email: string | null | undefined, autorizados: string[]): boolean {
  if (!email) return false;
  return autorizados.includes(email.trim().toLowerCase());
}
