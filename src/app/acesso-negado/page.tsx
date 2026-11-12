import { signIn, signOut } from "@/auth";

export const metadata = { title: "Acesso negado · Casamento S&P" };

export default function PaginaAcessoNegado() {
  return (
    <main className="tela-central">
      <div className="cartao">
        <span className="marca-monograma" aria-hidden="true">
          S<em>&amp;</em>P
        </span>
        <h1>Conta sem acesso</h1>
        <p className="texto-suave">
          Este painel é só para a Sophia e o Pedro. A conta do Google que entrou não tem permissão.
          Escolha a conta certa:
        </p>
        <form
          action={async () => {
            "use server";
            // Sai da sessão e já abre o Google pedindo para escolher a conta.
            await signOut({ redirect: false });
            await signIn("google", { redirectTo: "/" });
          }}
        >
          <button type="submit">Entrar com outra conta do Google</button>
        </form>
      </div>
    </main>
  );
}
