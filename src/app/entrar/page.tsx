import { redirect } from "next/navigation";
import { auth, loginDevAtivo, signIn } from "@/auth";

export const metadata = { title: "Entrar · Casamento S&P" };

export default async function PaginaEntrar() {
  const sessao = await auth();
  if (sessao?.user) redirect("/");

  return (
    <main className="tela-central">
      <div className="cartao">
        <h1>Casamento Sophia &amp; Pedro</h1>
        <p className="texto-suave">Painel de gestão. Entre com sua conta Google.</p>
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/" });
          }}
        >
          <button type="submit">Entrar com Google</button>
        </form>

        {loginDevAtivo && (
          <form
            action={async (dados: FormData) => {
              "use server";
              await signIn("dev", { email: dados.get("email"), redirectTo: "/" });
            }}
          >
            <p className="texto-suave">Login de desenvolvimento (só local)</p>
            <input name="email" type="email" placeholder="seu e-mail autorizado" required />
            <button type="submit" className="secundario">
              Entrar sem Google
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
