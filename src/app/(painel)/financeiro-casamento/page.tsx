import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { ResumoPagamento } from "./CartaoContrato";
import { ListaContratos } from "./ListaContratos";

export const metadata = { title: "Financeiro Casamento · Casamento S&P" };

export default async function PaginaFinanceiroCasamento() {
  await exigirUsuario();
  const { resumos, totais } = await resumirFinanceiro(obterPlanilha(), hojeIso());
  // Primeiro o que ainda falta pagar, depois os planejados; os quitados vão para o fim.
  const ordem = (r: (typeof resumos)[number]) => (r.quitado ? 2 : r.contrato.situacao === "planejado" ? 1 : 0);
  const ordenados = [...resumos].sort((a, b) => ordem(a) - ordem(b));
  const temFechados = resumos.some((r) => r.contrato.situacao !== "planejado");

  return (
    <>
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

      {temFechados && (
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
        <ListaContratos resumos={ordenados} />
      )}
    </>
  );
}
