import Link from "next/link";
import { signOut } from "@/auth";
import { Icone } from "@/componentes/Icone";
import { Menu } from "@/componentes/Menu";
import { RegistrarServiceWorker } from "@/componentes/RegistrarServiceWorker";
import { exigirUsuario } from "@/lib/sessao";

function Marca() {
  return (
    <Link href="/" className="marca">
      <span className="marca-monograma" aria-hidden="true">
        S<em>&amp;</em>P
      </span>
      <span className="marca-texto">
        <strong>Sophia &amp; Pedro</strong>
        <small>25 · 07 · 2027</small>
      </span>
    </Link>
  );
}

function BotaoSair({ comTexto = false }: { comTexto?: boolean }) {
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/entrar" });
      }}
    >
      <button type="submit" className="botao-icone" aria-label="Sair" title="Sair">
        <Icone nome="sair" />
        {comTexto && <span>Sair</span>}
      </button>
    </form>
  );
}

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const email = await exigirUsuario();
  const nome = email.split("@")[0];

  return (
    <div className="painel">
      {/* Computador: barra lateral fixa com todas as seções */}
      <aside className="lateral">
        <Marca />
        <Menu variante="lateral" />
        <div className="lateral-rodape">
          <Link href="/avisos" className="lateral-link">
            <Icone nome="sino" />
            <span>Avisos</span>
          </Link>
          <Link href="/admin" className="lateral-link">
            <Icone nome="ajustes" />
            <span>Administração</span>
          </Link>
          <div className="lateral-usuario">
            <span className="avatar" aria-hidden="true">
              {nome.charAt(0).toUpperCase()}
            </span>
            <span className="lateral-email" title={email}>
              {email}
            </span>
            <BotaoSair />
          </div>
        </div>
      </aside>

      {/* Celular: barra de cima enxuta; as seções ficam na barra de baixo */}
      <header className="topo">
        <Marca />
        <div className="topo-acoes">
          <Link href="/avisos" className="botao-icone" aria-label="Avisos" title="Avisos">
            <Icone nome="sino" />
          </Link>
          <Link href="/admin" className="botao-icone" aria-label="Administração" title="Administração">
            <Icone nome="ajustes" />
          </Link>
          <BotaoSair />
        </div>
      </header>

      <main className="conteudo">{children}</main>
      <RegistrarServiceWorker />

      <Menu variante="inferior" />
    </div>
  );
}
