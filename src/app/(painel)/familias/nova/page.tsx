import Link from "next/link";
import { exigirUsuario } from "@/lib/sessao";
import { FormularioFamilia } from "../FormularioFamilia";

export const metadata = { title: "Nova família · Casamento S&P" };

export default async function PaginaNovaFamilia() {
  await exigirUsuario();
  return (
    <>
      <p>
        <Link href="/familias">← Voltar</Link>
      </p>
      <h1>Nova família</h1>
      <FormularioFamilia />
    </>
  );
}
