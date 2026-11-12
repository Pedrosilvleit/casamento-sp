import { redirect } from "next/navigation";
import { auth, loginDevAtivo, signIn } from "@/auth";
import { Buganvilia, LogoCirculo } from "@/componentes/Marca";

export const metadata = { title: "Entrar · Casamento S&P" };

export default async function PaginaEntrar() {
  const sessao = await auth();
  if (sessao?.user) redirect("/");

  return (
    <main className="tela-entrar">
      <Buganvilia variante="canto" className="entrar-ramo-canto" />
      <Buganvilia variante="pe" className="entrar-ramo-pe" />
      <div className="entrar-centro">
        <LogoCirculo className="entrar-logo" />
        <h1 className="entrar-nomes">Sophia &amp; Pedro</h1>
        <p className="entrar-data">25 · 07 · 2027</p>
        <p className="entrar-texto">
          Painel do casamento.
          <br />
          Entre com sua conta Google.
        </p>
      </div>
      <div className="entrar-acoes">
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/" });
          }}
        >
          <button type="submit" className="entrar-google">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" />
              <path fill="currentColor" opacity=".85" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" />
              <path fill="currentColor" opacity=".7" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9z" />
              <path fill="currentColor" opacity=".9" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6z" />
            </svg>
            Entrar com Google
          </button>
        </form>

        {loginDevAtivo && (
          <form
            action={async (dados: FormData) => {
              "use server";
              await signIn("dev", { email: dados.get("email"), redirectTo: "/" });
            }}
          >
            <p className="divisor">login de desenvolvimento (só local)</p>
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
