import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoExcluir } from "@/componentes/BotaoExcluir";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { nomeDaPessoa } from "@/modulos/atividades";
import { listarCategorias, listarLancamentosCasal } from "@/modulos/casal";
import { excluirLancamentoAcao } from "../../acoes";
import { FormularioLancamento } from "../../Formularios";

export const metadata = { title: "Editar lançamento · Casamento S&P" };

export default async function PaginaLancamento({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const { id } = await params;
  const planilha = obterPlanilha();
  const [lancamentos, categorias] = await Promise.all([listarLancamentosCasal(planilha), listarCategorias(planilha)]);
  const l = lancamentos.find((x) => x.id === id);
  if (!l) notFound();

  return (
    <>
      <Link href={`/casal?mes=${l.data.slice(0, 7)}`} className="voltar">
        <Icone nome="voltar" tamanho={18} /> Dia a dia
      </Link>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Editar lançamento</p>
          <h1>{l.descricao}</h1>
          <p className="texto-suave">
            {formatarData(l.data)} · {formatarReais(l.valor)}
            {l.autor && ` · lançado por ${nomeDaPessoa(l.autor)}`}
          </p>
        </div>
      </header>
      <FormularioLancamento categorias={categorias} hoje={hojeIso()} lancamento={l} />
      <div className="acoes zona-perigo">
        <BotaoExcluir
          acao={excluirLancamentoAcao}
          id={l.id}
          pergunta={`Excluir o lançamento ${l.descricao} (${formatarReais(l.valor)})?`}
          rotulo="Excluir lançamento"
        />
      </div>
    </>
  );
}
