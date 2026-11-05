import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoExcluir } from "@/componentes/BotaoExcluir";
import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarLancamentos } from "@/modulos/financeiro-casados";
import { excluirLancamentoAcao } from "../acoes";
import { FormularioLancamento } from "../FormularioLancamento";

export const metadata = { title: "Editar lançamento · Casamento S&P" };

export default async function PaginaLancamento({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const { id } = await params;
  const lancamentos = await listarLancamentos(obterPlanilha());
  const lancamento = lancamentos.find((l) => l.id === id);
  if (!lancamento) notFound();
  const categorias = [...new Set(lancamentos.map((l) => l.categoria).filter(Boolean))].sort();

  return (
    <>
      <p>
        <Link href="/financeiro-casados">← Financeiro Casados</Link>
      </p>
      <h1>Editar lançamento</h1>
      <FormularioLancamento lancamento={lancamento} categorias={categorias} hoje={hojeIso()} />
      <div className="acoes">
        <BotaoExcluir
          acao={excluirLancamentoAcao}
          id={lancamento.id}
          pergunta={`Excluir o lançamento "${lancamento.descricao}"?`}
          rotulo="Excluir lançamento"
        />
      </div>
    </>
  );
}
