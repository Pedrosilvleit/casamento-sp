import Link from "next/link";
import { AbasFinanceiro } from "@/componentes/Menu";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import {
  listarLancamentos,
  nomeDoMes,
  resumirMes,
  resumirPorMes,
  saldoAcumulado,
} from "@/modulos/financeiro-casados";
import { FormularioLancamento } from "./FormularioLancamento";

export const metadata = { title: "Financeiro Casados · Casamento S&P" };

export default async function PaginaFinanceiroCasados() {
  await exigirUsuario();
  const hoje = hojeIso();
  const lancamentos = await listarLancamentos(obterPlanilha());
  const mesAtual = resumirMes(hoje.slice(0, 7), lancamentos);
  const meses = resumirPorMes(lancamentos);
  const categorias = [...new Set(lancamentos.map((l) => l.categoria).filter(Boolean))].sort();

  return (
    <>
      <AbasFinanceiro />
      <h1>Financeiro Casados</h1>

      <div className="numeros">
        <div className="numero">
          <strong>{formatarReais(mesAtual.saldo)}</strong>
          <span>saldo de {nomeDoMes(mesAtual.mes)}</span>
        </div>
        <div className="numero">
          <strong>{formatarReais(mesAtual.entradas)}</strong>
          <span>entradas do mês</span>
        </div>
        <div className="numero">
          <strong>{formatarReais(mesAtual.saidas)}</strong>
          <span>saídas do mês</span>
        </div>
        <div className="numero">
          <strong>{formatarReais(saldoAcumulado(lancamentos, hoje))}</strong>
          <span>saldo acumulado</span>
        </div>
      </div>

      <details open={lancamentos.length === 0}>
        <summary>
          <strong>+ Novo lançamento</strong>
        </summary>
        <div style={{ marginTop: "0.75rem" }}>
          <FormularioLancamento categorias={categorias} hoje={hoje} />
        </div>
      </details>

      {meses.length === 0 && (
        <p className="vazio">Nenhum lançamento ainda. Registre a primeira entrada ou saída acima.</p>
      )}

      {meses.map((m) => (
        <section key={m.mes}>
          <h2 style={{ textTransform: "capitalize" }}>{nomeDoMes(m.mes)}</h2>
          <p className="texto-suave">
            Entradas {formatarReais(m.entradas)} · Saídas {formatarReais(m.saidas)} ·{" "}
            <strong>Saldo {formatarReais(m.saldo)}</strong>
          </p>
          <div className="rolagem">
            <table className="tabela">
              <tbody>
                {m.lancamentos.map((l) => (
                  <tr key={l.id}>
                    <td>{formatarData(l.data).slice(0, 5)}</td>
                    <td>
                      <Link href={`/financeiro-casados/${l.id}`}>{l.descricao}</Link>
                      {l.categoria && <span className="etiqueta" style={{ marginLeft: 6 }}>{l.categoria}</span>}
                    </td>
                    <td className="valor" style={{ color: l.tipo === "entrada" ? "var(--ok)" : "var(--nao)" }}>
                      {l.tipo === "entrada" ? "+" : "−"} {formatarReais(l.valor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}
