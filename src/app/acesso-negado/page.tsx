import { signIn, signOut } from "@/auth";
import { Monograma } from "@/componentes/Marca";

export const metadata = { title: "Acesso negado · Casamento S&P" };

export default function PaginaAcessoNegado() {
  return (
    <main className="tela-central">
      <div className="cartao">
        <Monograma tamanho={64} className="marca-monograma" />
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
