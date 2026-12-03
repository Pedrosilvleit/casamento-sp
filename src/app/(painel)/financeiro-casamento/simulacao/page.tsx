import Link from "next/link";
import { formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { carregarCasal, guardadoPorFinalidade } from "@/modulos/casal";
import { resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { SimuladorCasamento } from "./SimuladorCasamento";

export const metadata = { title: "Simulação do casamento · Casamento S&P" };

export default async function PaginaSimulacaoCasamento() {
  await exigirUsuario();
  const hoje = hojeIso();
  const planilha = obterPlanilha();
  const [{ resumos }, casal] = await Promise.all([resumirFinanceiro(planilha, hoje), carregarCasal(planilha)]);
  const guardado = guardadoPorFinalidade(casal.investimentos, casal.movimentos);

  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Financeiro · Casamento</p>
          <h1>Simulação</h1>
          <p className="texto-suave">
            E se…? Mude o pagamento de um mês num contrato (o 13º no buffet, por exemplo), teste uma cotação nova ou inclua os
            itens planejados, e veja como ficam as parcelas de cada mês. Nada aqui é gravado.
          </p>
        </div>
      </header>
      {guardado.aDecidir > 0 && (
        <p className="texto-suave">
          Guardado a decidir: <strong>{formatarReais(guardado.aDecidir)}</strong> (fora da cobertura).{" "}
          <Link href="/casal/investimentos">Ver investimentos</Link>
        </p>
      )}
      <SimuladorCasamento resumos={resumos} hoje={hoje} totalInvestido={guardado.casamento} />
    </>
  );
}
