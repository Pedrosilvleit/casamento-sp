import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoExcluir } from "@/componentes/BotaoExcluir";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { ehReservado, listarConvidados } from "@/modulos/convidados";
import { listarFamilias, resumirFamilia, ROTULO_LADO } from "@/modulos/familias";
import { ListaConvidados } from "../../convidados/ListaConvidados";
import { excluirFamiliaAcao } from "../acoes";
import { AdicionarNaFamilia } from "../AdicionarNaFamilia";
import { FormularioFamilia } from "../FormularioFamilia";

export const metadata = { title: "Família · Casamento S&P" };

export default async function PaginaFamilia({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const { id } = await params;
  const planilha = obterPlanilha();
  const [familias, convidados] = await Promise.all([
    listarFamilias(planilha),
    listarConvidados(planilha),
  ]);
  const familia = familias.find((f) => f.id === id);
  if (!familia) notFound();
  const r = resumirFamilia(familia, convidados);
  const nomeDa = new Map(familias.map((f) => [f.id, f.nome]));
  const candidatos = convidados
    .filter((c) => c.familiaId !== familia.id && !ehReservado(c))
    .map((c) => ({ id: c.id, nome: c.nome, familia: nomeDa.get(c.familiaId) ?? "" }));

  return (
    <>
      <p>
        <Link href="/familias">← Famílias</Link>
      </p>
      <div className="titulo-secao">
        <h1>{familia.nome}</h1>
        <div className="titulo-acoes">
          <AdicionarNaFamilia familiaId={familia.id} familia={familia.nome} candidatos={candidatos} className="botao secundario" />
          <Link href={`/convidados/novo?familia=${familia.id}`} className="botao">
            + Convidado novo
          </Link>
        </div>
      </div>
      <p className="texto-suave">
        {ROTULO_LADO[familia.lado]}
        {familia.observacao && ` · ${familia.observacao}`}
      </p>

      <div className="numeros">
        <div className="numero">
          <strong>{r.membros.length}</strong>
          <span>pessoas</span>
        </div>
        <div className="numero">
          <strong>{r.confirmados}</strong>
          <span>confirmados</span>
        </div>
        <div className="numero">
          <strong>{r.pendentes}</strong>
          <span>pendentes</span>
        </div>
        <div className="numero">
          <strong>{r.naoVao}</strong>
          <span>não vão</span>
        </div>
      </div>

      <ListaConvidados convidados={r.membros} voltarPara={`/familias/${familia.id}`} />
      <p className="texto-suave">
        Para incluir quem já está na lista, use “Adicionar convidados”: dá para marcar várias pessoas de uma vez.
      </p>

      <h2>Editar família</h2>
      <FormularioFamilia familia={familia} />
      <div className="acoes">
        <BotaoExcluir
          acao={excluirFamiliaAcao}
          id={familia.id}
          pergunta={`Excluir a família ${familia.nome}? Os ${r.membros.length} convidado(s) dela continuam na lista, só ficam sem família.`}
          rotulo="Excluir família"
        />
      </div>
    </>
  );
}
