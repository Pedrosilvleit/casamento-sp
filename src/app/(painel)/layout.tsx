import Link from "next/link";
import { signOut } from "@/auth";
import { Menu } from "@/componentes/Menu";
import { exigirUsuario } from "@/lib/sessao";

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const email = await exigirUsuario();

  return (
    <>
      <header className="cabecalho">
        <div className="cabecalho-topo">
          <Link href="/" className="marca">
            Casamento S&amp;P
          </Link>
          <div className="usuario">
            <span>{email}</span>
            <Link href="/admin" aria-label="Administração" title="Administração">
              ⚙
            </Link>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/entrar" });
              }}
            >
              <button type="submit" className="secundario">
                Sair
              </button>
            </form>
          </div>
        </div>
        <Menu />
      </header>
      <main className="conteudo">{children}</main>
    </>
  );
}
