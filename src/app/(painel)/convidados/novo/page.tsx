import Link from "next/link";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarFamilias } from "@/modulos/familias";
import { FormularioConvidado } from "../FormularioConvidado";

export const metadata = { title: "Novo convidado · Casamento S&P" };

export default async function PaginaNovoConvidado({
  searchParams,
}: {
  searchParams: Promise<{ familia?: string }>;
}) {
  await exigirUsuario();
  const { familia = "" } = await searchParams;
  const familias = await listarFamilias(obterPlanilha());
  const voltarPara = familia ? `/familias/${familia}` : undefined;

  return (
    <>
      <p>
        <Link href={voltarPara ?? "/convidados"}>← Voltar</Link>
      </p>
      <h1>Novo convidado</h1>
      <FormularioConvidado familias={familias} familiaInicial={familia} voltarPara={voltarPara} />
    </>
  );
}
