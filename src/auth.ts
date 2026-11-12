import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { emailAutorizado, lerEmailsAutorizados } from "@/lib/acesso";

const autorizados = () => lerEmailsAutorizados(process.env.EMAILS_AUTORIZADOS);

/** Login de desenvolvimento: só fora de produção e com LOGIN_DEV=sim. */
export const loginDevAtivo =
  process.env.NODE_ENV !== "production" && process.env.LOGIN_DEV === "sim";

// "select_account": o Google sempre pergunta qual conta usar, em vez de entrar direto com a
// conta que já está logada no navegador (que pode não ser a autorizada).
const provedores: Provider[] = [Google({ authorization: { params: { prompt: "select_account" } } })];

if (loginDevAtivo) {
  provedores.push(
    Credentials({
      id: "dev",
      name: "Desenvolvimento",
      credentials: { email: { label: "E-mail", type: "email" } },
      authorize(credenciais) {
        const email = String(credenciais?.email ?? "");
        return emailAutorizado(email, autorizados()) ? { id: email, email, name: email } : null;
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: provedores,
  trustHost: true,
  pages: { signIn: "/entrar", error: "/acesso-negado" },
  callbacks: {
    signIn({ user }) {
      return emailAutorizado(user.email, autorizados());
    },
  },
});
