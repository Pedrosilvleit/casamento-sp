import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { FormularioPagamento } from "../../Formularios";

export const metadata = { title: "Registrar pagamento · Casamento S&P" };

export default async function PaginaNovoPagamento({
  searchParams,
}: {
  searchParams: Promise<{ contrato?: string }>;
}) {
  await exigirUsuario();
  const { contrato: contratoId } = await searchParams;
  const hoje = hojeIso();
  const { resumos } = await resumirFinanceiro(obterPlanilha(), hoje);
  const escolhido = resumos.find((r) => r.contrato.id === contratoId);
  // Na escolha, os contratos com saldo vêm primeiro.
  const opcoes = [...resumos]
    .sort((a, b) => Number(a.quitado) - Number(b.quitado))
    .map((r) => ({
      id: r.contrato.id,
      nome: r.quitado ? `${r.contrato.nome} (quitado)` : `${r.contrato.nome} · faltam ${formatarReais(r.saldo)}`,
    }));

  return (
    <>
      <Link href={escolhido ? `/financeiro-casamento/${escolhido.contrato.id}` : "/financeiro-casamento"} className="voltar">
        <Icone nome="voltar" tamanho={18} /> Voltar
      </Link>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Financeiro Casamento</p>
          <h1>Registrar pagamento</h1>
          {escolhido && (
            <p className="texto-suave">
              {escolhido.contrato.nome} · faltam <span className="texto-falta">{formatarReais(escolhido.saldo)}</span>
            </p>
          )}
        </div>
      </header>
      {resumos.length === 0 ? (
        <p className="vazio">
          Cadastre um contrato primeiro. <Link href="/financeiro-casamento/novo">Novo contrato</Link>
        </p>
      ) : (
        <FormularioPagamento contratoId={escolhido?.contrato.id} contratos={opcoes} hoje={hoje} />
      )}
    </>
  );
}
