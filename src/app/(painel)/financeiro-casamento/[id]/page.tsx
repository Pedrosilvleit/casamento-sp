import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoExcluir } from "@/componentes/BotaoExcluir";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { excluirContratoAcao } from "../acoes";
import { NumerosContrato } from "../CartaoContrato";
import { FormularioContrato, FormularioPagamento } from "../Formularios";

export const metadata = { title: "Contrato · Casamento S&P" };

export default async function PaginaContrato({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const { id } = await params;
  const hoje = hojeIso();
  const { resumos } = await resumirFinanceiro(obterPlanilha(), hoje);
  const resumo = resumos.find((r) => r.contrato.id === id);
  if (!resumo) notFound();
  const { contrato } = resumo;

  return (
    <>
      <p>
        <Link href="/financeiro-casamento">← Financeiro Casamento</Link>
      </p>
      <h1>{contrato.nome}</h1>
      {contrato.observacao && <p className="texto-suave">{contrato.observacao}</p>}
      <NumerosContrato resumo={resumo} />

      <h2>Registrar pagamento</h2>
      <FormularioPagamento contratoId={contrato.id} hoje={hoje} />

      <h2>Histórico de pagamentos</h2>
      {resumo.pagamentos.length === 0 ? (
        <p className="vazio">Nenhum pagamento registrado.</p>
      ) : (
        <div className="rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th>Data</th>
                <th>Tipo</th>
                <th className="valor">Valor</th>
                <th>Obs.</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {resumo.pagamentos.map((p) => (
                <tr key={p.id}>
                  <td>{formatarData(p.data)}</td>
                  <td>{p.tipo === "entrada" ? "Entrada" : "Parcela"}</td>
                  <td className="valor">{formatarReais(p.valor)}</td>
                  <td>{p.observacao}</td>
                  <td>
                    <Link href={`/financeiro-casamento/pagamentos/${p.id}`}>editar</Link>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={2}>Total pago</th>
                <th className="valor">{formatarReais(resumo.pago)}</th>
                <th colSpan={2}></th>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <h2>Editar contrato</h2>
      <FormularioContrato contrato={contrato} />
      <div className="acoes">
        <BotaoExcluir
          acao={excluirContratoAcao}
          id={contrato.id}
          pergunta={`Excluir o contrato ${contrato.nome} e os ${resumo.pagamentos.length} pagamento(s) dele?`}
          rotulo="Excluir contrato"
        />
      </div>
    </>
  );
}
