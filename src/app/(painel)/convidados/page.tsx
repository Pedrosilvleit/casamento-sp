import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { calcularTotais, listarConvidados } from "@/modulos/convidados";
import { listarFamilias } from "@/modulos/familias";
import { PainelConvidados } from "./PainelConvidados";
import { ResumoConvidados } from "./ResumoConvidados";

export const metadata = { title: "Convidados · Casamento S&P" };

export default async function PaginaConvidados({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string | string[]; presenca?: string; tipo?: string }>;
}) {
  await exigirUsuario();
  const { busca, presenca, tipo } = await searchParams;
  const planilha = obterPlanilha();
  const [convidados, familias] = await Promise.all([
    listarConvidados(planilha),
    listarFamilias(planilha),
  ]);

  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Lista de convidados</p>
          <h1>Convidados</h1>
        </div>
        <Link href="/convidados/novo" className="botao">
          <Icone nome="mais" tamanho={18} />
          Adicionar
        </Link>
      </header>

      <ResumoConvidados totais={calcularTotais(convidados)} />

      <PainelConvidados
        buscaInicial={Array.isArray(busca) ? busca[0] : busca}
        presencaInicial={presenca === "confirmado" || presenca === "pendente" || presenca === "nao_vai" ? presenca : ""}
        tipoInicial={tipo === "adulto" || tipo === "crianca" ? tipo : ""}
        convidados={convidados}
        familias={familias.map((f) => ({ id: f.id, nome: f.nome, lado: f.lado }))}
      />
    </>
  );
}
