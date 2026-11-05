import Link from "next/link";
import { signOut } from "@/auth";

export const metadata = { title: "Acesso negado · Casamento S&P" };

export default function PaginaAcessoNegado() {
  return (
    <main className="tela-central">
      <div className="cartao">
        <h1>Acesso negado</h1>
        <p className="texto-suave">
          Este painel é só para a Sophia e o Pedro. A conta que você usou não tem permissão para
          entrar.
        </p>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/entrar" });
          }}
        >
          <button type="submit">Entrar com outra conta</button>
        </form>
        <Link href="/entrar">Voltar</Link>
      </div>
    </main>
  );
}
