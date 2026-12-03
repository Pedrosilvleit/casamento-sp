import Link from "next/link";
import { formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { carregarCasal, guardadoPorFinalidade } from "@/modulos/casal";
import { resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { projetarCronogramaCasamento } from "@/modulos/financeiro-projecao";
import { TelaProjecoes } from "./TelaProjecoes";

export const metadata = { title: "Projeções · Casamento S&P" };

export default async function PaginaProjecoes() {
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
          <h1>Projeções</h1>
          <p className="texto-suave">
            Quanto sai por mês até o fim dos prazos, com o saldo de cada contrato dividido pelos meses que faltam.
          </p>
        </div>
      </header>
      {guardado.aDecidir > 0 && (
        <p className="texto-suave">
          Guardado a decidir: <strong>{formatarReais(guardado.aDecidir)}</strong> (fora da cobertura).{" "}
          <Link href="/casal/investimentos">Ver investimentos</Link>
        </p>
      )}
      <TelaProjecoes
        hoje={hoje}
        fechados={projetarCronogramaCasamento(resumos, hoje)}
        comPlanejados={projetarCronogramaCasamento(resumos, hoje, { incluirPlanejados: true })}
        temPlanejados={resumos.some((r) => r.contrato.situacao === "planejado")}
        totalInvestido={guardado.casamento}
      />
    </>
  );
}
