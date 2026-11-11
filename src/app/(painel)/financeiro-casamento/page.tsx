import Link from "next/link";
import { AbasFinanceiro } from "@/componentes/Menu";
import { formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { NumerosContrato } from "./CartaoContrato";

export const metadata = { title: "Financeiro Casamento · Casamento S&P" };

export default async function PaginaFinanceiroCasamento() {
  await exigirUsuario();
  const { resumos, totais } = await resumirFinanceiro(obterPlanilha(), hojeIso());

  return (
    <>
      <AbasFinanceiro />
      <div className="titulo-secao">
        <h1>Financeiro Casamento</h1>
        <Link href="/financeiro-casamento/novo" className="botao">
          + Novo contrato
        </Link>
      </div>

      <div className="numeros">
        <div className="numero">
          <strong>{formatarReais(totais.pago)}</strong>
          <span>pago no total</span>
        </div>
        <div className="numero">
          <strong>{formatarReais(totais.restante)}</strong>
          <span>falta para quitar</span>
        </div>
        <div className="numero">
          <strong>{formatarReais(totais.valorTotal)}</strong>
          <span>soma dos contratos</span>
        </div>
      </div>

      {resumos.length === 0 && <p className="vazio">Nenhum contrato cadastrado ainda.</p>}

      {resumos.map((resumo) => (
        <section key={resumo.contrato.id}>
          <div className="titulo-secao">
            <h2>
              <Link href={`/financeiro-casamento/${resumo.contrato.id}`}>{resumo.contrato.nome}</Link>
            </h2>
            <Link href={`/financeiro-casamento/${resumo.contrato.id}`}>
              {resumo.pagamentos.length} pagamento(s) →
            </Link>
          </div>
          <NumerosContrato resumo={resumo} />
        </section>
      ))}
    </>
  );
}
