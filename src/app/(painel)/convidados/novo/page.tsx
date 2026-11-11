import Link from "next/link";
import { Icone } from "@/componentes/Icone";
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
      <Link href={voltarPara ?? "/convidados"} className="voltar">
        <Icone nome="voltar" tamanho={18} /> Voltar
      </Link>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Lista de convidados</p>
          <h1>Novo convidado</h1>
        </div>
      </header>
      <FormularioConvidado familias={familias} familiaInicial={familia} voltarPara={voltarPara} />
    </>
  );
}
