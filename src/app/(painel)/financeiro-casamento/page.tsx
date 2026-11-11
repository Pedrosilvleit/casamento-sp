import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { AbasFinanceiro } from "@/componentes/Menu";
import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { CartaoContrato, ResumoPagamento } from "./CartaoContrato";

export const metadata = { title: "Financeiro Casamento · Casamento S&P" };

export default async function PaginaFinanceiroCasamento() {
  await exigirUsuario();
  const { resumos, totais } = await resumirFinanceiro(obterPlanilha(), hojeIso());
  // Primeiro o que ainda falta pagar; os quitados vão para o fim.
  const ordenados = [...resumos].sort((a, b) => Number(a.quitado) - Number(b.quitado));

  return (
    <>
      <AbasFinanceiro />
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Financeiro</p>
          <h1>Casamento</h1>
        </div>
        {resumos.length > 0 && (
          <Link href="/financeiro-casamento/pagamentos/novo" className="botao">
            <Icone nome="mais" tamanho={18} /> Registrar pagamento
          </Link>
        )}
      </header>

      {resumos.length > 0 && (
        <section className="cartao resumo-financeiro" aria-label="Total dos contratos">
          <ResumoPagamento pago={totais.pago} total={totais.valorTotal} falta={totais.restante} grande />
        </section>
      )}

      <div className="titulo-grupo-linha">
        <h2 className="titulo-grupo">
          Contratos <span>{resumos.length}</span>
        </h2>
        <Link href="/financeiro-casamento/novo" className="botao secundario botao-pequeno">
          <Icone nome="mais" tamanho={16} /> Novo contrato
        </Link>
      </div>

      {resumos.length === 0 ? (
        <p className="vazio">
          Nenhum contrato cadastrado ainda. Comece em “Novo contrato” (ex.: buffet, fotógrafo).
        </p>
      ) : (
        <div className="lista-contratos">
          {ordenados.map((resumo) => (
            <CartaoContrato key={resumo.contrato.id} resumo={resumo} />
          ))}
        </div>
      )}
    </>
  );
}
