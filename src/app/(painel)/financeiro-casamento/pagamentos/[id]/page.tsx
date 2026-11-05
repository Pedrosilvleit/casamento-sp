import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoExcluir } from "@/componentes/BotaoExcluir";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarContratos, listarPagamentos } from "@/modulos/financeiro-casamento";
import { excluirPagamentoAcao } from "../../acoes";
import { FormularioPagamento } from "../../Formularios";

export const metadata = { title: "Editar pagamento · Casamento S&P" };

export default async function PaginaPagamento({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const { id } = await params;
  const planilha = obterPlanilha();
  const [pagamentos, contratos] = await Promise.all([
    listarPagamentos(planilha),
    listarContratos(planilha),
  ]);
  const pagamento = pagamentos.find((p) => p.id === id);
  if (!pagamento) notFound();
  const contrato = contratos.find((c) => c.id === pagamento.contratoId);

  return (
    <>
      <p>
        <Link href={`/financeiro-casamento/${pagamento.contratoId}`}>
          ← {contrato?.nome ?? "Contrato"}
        </Link>
      </p>
      <h1>Editar pagamento</h1>
      <FormularioPagamento contratoId={pagamento.contratoId} pagamento={pagamento} hoje={hojeIso()} />
      <div className="acoes">
        <BotaoExcluir
          acao={excluirPagamentoAcao}
          id={pagamento.id}
          extras={{ contrato_id: pagamento.contratoId }}
          pergunta={`Excluir o pagamento de ${formatarReais(pagamento.valor)} do dia ${formatarData(pagamento.data)}?`}
          rotulo="Excluir pagamento"
        />
      </div>
    </>
  );
}
