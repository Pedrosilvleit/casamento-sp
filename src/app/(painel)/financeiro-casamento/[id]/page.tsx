import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoExcluir } from "@/componentes/BotaoExcluir";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { categoriaDoContrato, resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { excluirContratoAcao } from "../acoes";
import { NumerosContrato, SeloOrcamento } from "../CartaoContrato";
import { FormularioContrato } from "../Formularios";

export const metadata = { title: "Contrato · Casamento S&P" };

export default async function PaginaContrato({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const { id } = await params;
  const hoje = hojeIso();
  const { resumos } = await resumirFinanceiro(obterPlanilha(), hoje);
  const resumo = resumos.find((r) => r.contrato.id === id);
  if (!resumo) notFound();
  const { contrato } = resumo;
  // Mais recentes primeiro.
  const pagamentos = [...resumo.pagamentos].reverse();

  return (
    <>
      <Link href="/financeiro-casamento" className="voltar">
        <Icone nome="voltar" tamanho={18} /> Financeiro Casamento
      </Link>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Contrato</p>
          <h1>{contrato.nome}</h1>
          <span className="etiquetas-contrato">
            {contrato.situacao === "planejado" && <span className="etiqueta etiqueta-planejado">Planejado</span>}
            <span className="etiqueta">{categoriaDoContrato(contrato)}</span>
            <SeloOrcamento resumo={resumo} />
          </span>
          {contrato.observacao && <p className="texto-suave">{contrato.observacao}</p>}
        </div>
        <Link href={`/financeiro-casamento/pagamentos/novo?contrato=${contrato.id}`} className="botao">
          <Icone nome="mais" tamanho={18} /> Registrar pagamento
        </Link>
      </header>

      <NumerosContrato resumo={resumo} />

      <h2 className="titulo-grupo">
        Pagamentos <span>{pagamentos.length}</span>
      </h2>
      {pagamentos.length === 0 ? (
        <p className="vazio">Nenhum pagamento registrado ainda.</p>
      ) : (
        <ul className="lista-pagamentos cartao">
          {pagamentos.map((p) => (
            <li key={p.id}>
              <Link href={`/financeiro-casamento/pagamentos/${p.id}`} className="pagamento-linha">
                <span className="pagamento-data">
                  <strong>{formatarData(p.data)}</strong>
                  <small>
                    {p.tipo === "entrada" ? "Entrada" : "Parcela"}
                    {p.observacao && ` · ${p.observacao}`}
                  </small>
                </span>
                <span className="texto-pago">+ {formatarReais(p.valor)}</span>
                <Icone nome="editar" tamanho={16} className="pagamento-editar" />
              </Link>
            </li>
          ))}
          <li className="pagamento-total">
            <span>Total pago</span>
            <strong className="texto-pago">{formatarReais(resumo.pago)}</strong>
          </li>
        </ul>
      )}

      <details className="editar-recolhido">
        <summary>
          <Icone nome="editar" tamanho={16} /> Editar contrato
        </summary>
        <FormularioContrato contrato={contrato} />
        <div className="acoes zona-perigo">
          <BotaoExcluir
            acao={excluirContratoAcao}
            id={contrato.id}
            pergunta={`Excluir o contrato ${contrato.nome} e os ${resumo.pagamentos.length} pagamento(s) dele?`}
            rotulo="Excluir contrato"
          />
        </div>
      </details>
    </>
  );
}
