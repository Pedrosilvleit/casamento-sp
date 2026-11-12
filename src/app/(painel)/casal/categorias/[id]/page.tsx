import Link from "next/link";
import { notFound } from "next/navigation";
import { Formulario } from "@/componentes/Formulario";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarCategorias, listarLancamentosCasal } from "@/modulos/casal";
import { excluirCategoriaAcao } from "../../acoes";
import { nomeDoMes } from "../../componentes";
import { FormularioCategoria } from "../../Formularios";

export const metadata = { title: "Categoria · Casamento S&P" };

export default async function PaginaCategoria({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const { id } = await params;
  const planilha = obterPlanilha();
  const [categorias, lancamentos] = await Promise.all([listarCategorias(planilha), listarLancamentosCasal(planilha)]);
  const categoria = categorias.find((c) => c.id === id);
  if (!categoria) notFound();
  const mes = hojeIso().slice(0, 7);
  const doMes = lancamentos.filter((l) => l.categoriaId === id && l.data.startsWith(mes)).reverse();
  const total = doMes.reduce((t, l) => t + l.valor, 0);
  const entrada = categoria.tipo === "entrada";

  return (
    <>
      <Link href="/casal/categorias" className="voltar">
        <Icone nome="voltar" tamanho={18} /> Categorias e diário
      </Link>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Categoria</p>
          <h1>{categoria.nome}</h1>
          <p className="texto-suave">
            {entrada ? "Entrou" : "Gasto"} em {nomeDoMes(mes, false)}:{" "}
            <strong className={entrada ? "texto-pago" : "texto-falta"}>{formatarReais(total)}</strong>
            {categoria.mediaMensal > 0 && ` · média planejada ${formatarReais(categoria.mediaMensal)}/mês`}
          </p>
        </div>
        <Link href={`/casal/lancar?tipo=${categoria.tipo}`} className="botao">
          <Icone nome="mais" tamanho={18} /> Lançar
        </Link>
      </header>

      <h2 className="titulo-grupo">
        {entrada ? "Entradas" : "Gastos"} deste mês <span>{doMes.length}</span>
      </h2>
      {doMes.length === 0 ? (
        <p className="vazio">Nada lançado em {categoria.nome} neste mês.</p>
      ) : (
        <ul className="lista-pagamentos cartao">
          {doMes.map((l) => (
            <li key={l.id}>
              <Link href={`/casal/lancamentos/${l.id}`} className="pagamento-linha">
                <span className="pagamento-data">
                  <strong>{l.descricao}</strong>
                  <small>{formatarData(l.data)}</small>
                </span>
                <span className={entrada ? "texto-pago" : "texto-falta"}>
                  {entrada ? "+" : "−"} {formatarReais(l.valor)}
                </span>
                <Icone nome="editar" tamanho={16} className="pagamento-editar" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <details className="editar-recolhido">
        <summary>
          <Icone nome="editar" tamanho={16} /> Editar categoria
        </summary>
        <FormularioCategoria categoria={categoria} />
        <div className="acoes zona-perigo">
          <Formulario acao={excluirCategoriaAcao} rotuloBotao="Excluir categoria" className="formulario-excluir">
            <input type="hidden" name="id" value={categoria.id} />
          </Formulario>
        </div>
      </details>
    </>
  );
}
