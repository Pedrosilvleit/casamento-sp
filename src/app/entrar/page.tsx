import { redirect } from "next/navigation";
import { auth, loginDevAtivo, signIn } from "@/auth";

export const metadata = { title: "Entrar · Casamento S&P" };

export default async function PaginaEntrar() {
  const sessao = await auth();
  if (sessao?.user) redirect("/");

  return (
    <main className="tela-central">
      <div className="cartao">
        <span className="marca-monograma" aria-hidden="true">
          S<em>&amp;</em>P
        </span>
        <div>
          <p className="sobretitulo">25 · 07 · 2027</p>
          <h1>Sophia &amp; Pedro</h1>
        </div>
        <p className="texto-suave">Painel do casamento. Entre com sua conta Google.</p>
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
