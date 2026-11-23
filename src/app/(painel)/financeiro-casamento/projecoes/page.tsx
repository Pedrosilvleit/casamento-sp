import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { saldoInvestimento } from "@/modulos/casal-calculo";
import { carregarCasal } from "@/modulos/casal";
import { resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { projetarCronogramaCasamento } from "@/modulos/financeiro-projecao";
import { TelaProjecoes } from "./TelaProjecoes";

export const metadata = { title: "Projeções · Casamento S&P" };

export default async function PaginaProjecoes() {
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
          <h1>Projeções</h1>
          <p className="texto-suave">
            Quanto sai por mês até o fim dos prazos, com o saldo de cada contrato dividido pelos meses que faltam.
          </p>
        </div>
      </header>
      <TelaProjecoes
        hoje={hoje}
        fechados={projetarCronogramaCasamento(resumos, hoje)}
        comPlanejados={projetarCronogramaCasamento(resumos, hoje, { incluirPlanejados: true })}
        temPlanejados={resumos.some((r) => r.contrato.situacao === "planejado")}
        totalInvestido={Math.round(totalInvestido * 100) / 100}
      />
    </>
  );
}
