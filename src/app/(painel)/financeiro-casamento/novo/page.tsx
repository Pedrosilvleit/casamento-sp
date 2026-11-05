import Link from "next/link";
import { exigirUsuario } from "@/lib/sessao";
import { FormularioContrato } from "../Formularios";

export const metadata = { title: "Novo contrato · Casamento S&P" };

export default async function PaginaNovoContrato() {
  await exigirUsuario();
  return (
    <>
      <p>
        <Link href="/financeiro-casamento">← Voltar</Link>
      </p>
      <h1>Novo contrato</h1>
      <FormularioContrato />
    </>
  );
}
