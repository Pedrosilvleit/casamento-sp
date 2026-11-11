import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoExcluir } from "@/componentes/BotaoExcluir";
import { Icone } from "@/componentes/Icone";
import { formatarData } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { buscarConvidado, ehReservado, ROTULO_PRESENCA } from "@/modulos/convidados";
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
  const reservado = ehReservado(convidado);

  return (
    <>
      <Link href={voltarPara ?? "/convidados"} className="voltar">
        <Icone nome="voltar" tamanho={18} /> Voltar
      </Link>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">{reservado ? "Vaga reservada" : "Editar convidado"}</p>
          <h1>
            {reservado ? (
              <mark className="marca-reservado">{convidado.nome}</mark>
            ) : convidado.fornecedor ? (
              <mark className="marca-fornecedor">{convidado.nome}</mark>
            ) : (
              convidado.nome
            )}
          </h1>
          {!reservado && (
            <p className="texto-suave">
              <span className={`etiqueta etiqueta-${convidado.presenca}`}>{ROTULO_PRESENCA[convidado.presenca]}</span>
              {convidado.dataResposta && ` respondeu em ${formatarData(convidado.dataResposta)}`}
            </p>
          )}
        </div>
      </header>
      <FormularioConvidado convidado={convidado} familias={familias} voltarPara={voltarPara} />
      <div className="acoes zona-perigo">
        <BotaoExcluir
          acao={excluirConvidadoAcao}
          id={convidado.id}
          pergunta={
            reservado
              ? "Excluir esta vaga reservada? Isso apaga a linha da planilha e libera a vaga."
              : `Excluir ${convidado.nome} da lista de convidados? Isso apaga a linha da planilha.`
          }
          rotulo={reservado ? "Excluir vaga reservada" : "Excluir convidado"}
        />
      </div>
    </>
  );
}
