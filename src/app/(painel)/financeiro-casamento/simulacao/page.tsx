import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { saldoInvestimento } from "@/modulos/casal-calculo";
import { carregarCasal } from "@/modulos/casal";
import { resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { SimuladorCasamento } from "./SimuladorCasamento";

export const metadata = { title: "Simulação do casamento · Casamento S&P" };

export default async function PaginaSimulacaoCasamento() {
  await exigirUsuario();
  const hoje = hojeIso();
  const planilha = obterPlanilha();
  const [{ resumos }, casal] = await Promise.all([resumirFinanceiro(planilha, hoje), carregarCasal(planilha)]);
  const totalInvestido = casal.investimentos.reduce(
    (t, i) => t + saldoInvestimento(casal.movimentos.filter((m) => m.investimentoId === i.id)),
    0,
  );

  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Financeiro · Casamento</p>
          <h1>Simulação</h1>
          <p className="texto-suave">
            E se…? Abata um valor extra num contrato (o 13º no buffet, por exemplo), teste uma cotação nova ou inclua os
            itens planejados, e veja como ficam as parcelas de cada mês. Nada aqui é gravado.
          </p>
        </div>
      </header>
      <SimuladorCasamento resumos={resumos} hoje={hoje} totalInvestido={Math.round(totalInvestido * 100) / 100} />
    </>
  );
}
