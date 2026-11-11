import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { exigirUsuario } from "@/lib/sessao";
import { FormularioContrato } from "../Formularios";

export const metadata = { title: "Novo contrato · Casamento S&P" };

export default async function PaginaNovoContrato() {
  await exigirUsuario();
  return (
    <>
      <Link href="/financeiro-casamento" className="voltar">
        <Icone nome="voltar" tamanho={18} /> Voltar
      </Link>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Financeiro Casamento</p>
          <h1>Novo contrato</h1>
        </div>
      </header>
      <FormularioContrato />
    </>
  );
}
