import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoExcluir } from "@/componentes/BotaoExcluir";
import { formatarData } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { buscarConvidado, ROTULO_PRESENCA } from "@/modulos/convidados";
import { listarFamilias } from "@/modulos/familias";
import { excluirConvidadoAcao } from "../acoes";
import { FormularioConvidado } from "../FormularioConvidado";

export const metadata = { title: "Editar convidado · Casamento S&P" };

export default async function PaginaEditarConvidado({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ voltar?: string }>;
}) {
  await exigirUsuario();
  const { id } = await params;
  const { voltar } = await searchParams;
  const voltarPara = voltar?.startsWith("/") ? voltar : undefined;
  const planilha = obterPlanilha();
  const [convidado, familias] = await Promise.all([
    buscarConvidado(planilha, id),
    listarFamilias(planilha),
  ]);
  if (!convidado) notFound();

  return (
    <>
      <p>
        <Link href={voltarPara ?? "/convidados"}>← Voltar</Link>
      </p>
      <h1>{convidado.nome}</h1>
      <p className="texto-suave">
        Presença: {ROTULO_PRESENCA[convidado.presenca]}
        {convidado.dataResposta && ` (respondeu em ${formatarData(convidado.dataResposta)})`}
      </p>
      <FormularioConvidado convidado={convidado} familias={familias} voltarPara={voltarPara} />
      <div className="acoes">
        <BotaoExcluir
          acao={excluirConvidadoAcao}
          id={convidado.id}
          pergunta={`Excluir ${convidado.nome} da lista de convidados? Isso apaga a linha da planilha.`}
          rotulo="Excluir convidado"
        />
      </div>
    </>
  );
}
