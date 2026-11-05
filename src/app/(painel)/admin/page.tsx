import Link from "next/link";
import { exigirUsuario } from "@/lib/sessao";
import { BotaoMigrar } from "./BotaoMigrar";

export const metadata = { title: "Administração · Casamento S&P" };

export default async function PaginaAdmin() {
  await exigirUsuario();
  return (
    <>
      <h1>Administração</h1>

      <h2>Migrar a planilha antiga</h2>
      <p className="texto-suave">
        Copia, uma única vez, os dados das abas antigas (<em>lista de convidados</em>,{" "}
        <em>Cópia de FINANCEIRO</em> e <em>cortejo</em>) para as abas novas que o app usa. As abas
        antigas não são alteradas. Se alguma aba nova já tiver dados, a migração não roda.
      </p>
      <BotaoMigrar />

      <h2>Conexão com a planilha</h2>
      <p>
        <Link href="/diagnostico">Testar a conexão</Link>
      </p>
    </>
  );
}
