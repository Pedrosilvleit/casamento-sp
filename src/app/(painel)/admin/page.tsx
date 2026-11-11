import Link from "next/link";
import { exigirUsuario } from "@/lib/sessao";
import { BotaoMigrar } from "./BotaoMigrar";

export const metadata = { title: "Administração · Casamento S&P" };

export default async function PaginaAdmin() {
  await exigirUsuario();
  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Configurações</p>
          <h1>Administração</h1>
        </div>
      </header>

      <h2>Trazer os dados para o app</h2>
      <p className="texto-suave">
        Copia para o app os dados que vocês já têm <strong>nesta mesma planilha</strong>, nas abas{" "}
        <em>lista de convidados</em>, <em>Cópia de FINANCEIRO</em> e <em>cortejo</em>. Essas abas
        continuam como estão: nada nelas é alterado. O app guarda os dados dele em abas próprias
        (Convidados, Contratos, Financeiro Casamento, Ordem do cortejo…).
      </p>
      <p className="texto-suave">
        Pode rodar de novo sem medo: o que já foi trazido é pulado e não fica duplicado.
      </p>
      <BotaoMigrar />

      <h2>Conexão com a planilha</h2>
      <p>
        <Link href="/diagnostico">Testar a conexão</Link>
      </p>
    </>
  );
}
