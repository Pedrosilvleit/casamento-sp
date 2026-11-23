import Link from "next/link";
import { Medidor } from "@/componentes/Graficos";
import { Icone } from "@/componentes/Icone";
import { formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { diarioDoMes, diasNoMes, somaMensalDoDiario } from "@/modulos/casal-calculo";
import { carregarCasal, mediaRealPorCategoria, type Categoria } from "@/modulos/casal";
import { criarSugeridasAcao } from "../acoes";
import { nomeDoMes } from "../componentes";
import { FormularioCategoria } from "../Formularios";

export const metadata = { title: "Categorias e diário · Casamento S&P" };

function ListaCategorias({
  titulo,
  categorias,
  mediaReal,
  gastoNoMes,
}: {
  titulo: string;
  categorias: Categoria[];
  mediaReal: Map<string, number>;
  /** Gasto lançado no mês atual por categoria (saídas). */
  gastoNoMes: Map<string, number>;
}) {
  if (categorias.length === 0) return null;
  return (
    <>
      <h2 className="titulo-grupo">
        {titulo} <span>{categorias.length}</span>
      </h2>
      <ul className="lista-pagamentos cartao">
        {categorias.map((c) => (
          <li key={c.id}>
            <Link href={`/casal/categorias/${c.id}`} className="pagamento-linha">
              <span className="pagamento-data">
                <strong>{c.nome}</strong>
                <small>
                  {c.mediaMensal > 0 ? `média planejada ${formatarReais(c.mediaMensal)}/mês` : "sem média"}
                  {mediaReal.has(c.id) && ` · real ${formatarReais(mediaReal.get(c.id)!)}/mês`}
                </small>
              </span>
              <Icone nome="editar" tamanho={16} className="pagamento-editar" />
            </Link>
            {c.tipo === "saida" && c.mediaMensal > 0 && (
              <div className="meta-categoria">
                <Medidor
                  valor={gastoNoMes.get(c.id) ?? 0}
                  total={c.mediaMensal}
                  formato="reais"
                  titulo={`${c.nome} neste mês`}
                  classe={(gastoNoMes.get(c.id) ?? 0) > c.mediaMensal ? "serie-2" : "medidor-pago"}
                  rodape={
                    <span>
                      Neste mês: {formatarReais(gastoNoMes.get(c.id) ?? 0)} de {formatarReais(c.mediaMensal)}
                    </span>
                  }
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export default async function PaginaCategorias() {
  await exigirUsuario();
  const hoje = hojeIso();
  const mes = hoje.slice(0, 7);
  const dados = await carregarCasal(obterPlanilha());
  const { categorias, lancamentos } = dados;
  const mediaReal = mediaRealPorCategoria(lancamentos, hoje, dados.config.dataInicial);
  const doDiario = categorias.filter((c) => c.diario);
  const soma = somaMensalDoDiario(categorias);
  const dias = diasNoMes(mes);
  const exato = soma / dias;
  const diario = diarioDoMes(soma, mes);
  const gastoNoMes = new Map<string, number>();
  for (const l of lancamentos) {
    if (l.data.startsWith(mes) && l.tipo === "saida") gastoNoMes.set(l.categoriaId, (gastoNoMes.get(l.categoriaId) ?? 0) + l.valor);
  }

  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Lançamentos Casal</p>
          <h1>Categorias e diário</h1>
        </div>
      </header>

      {categorias.length === 0 && (
        <section className="cartao comecar">
          <p>Comece com as categorias mais comuns (dá para mudar tudo depois):</p>
          <form action={criarSugeridasAcao}>
            <button type="submit">Criar categorias sugeridas</button>
          </form>
        </section>
      )}

      {categorias.length > 0 && (
        <section className="cartao calculo-diario">
          <div className="calculo-topo">
            <div>
              <span className="rotulo">Diário de {nomeDoMes(mes, false)}</span>
              <p className="valor-destaque">
                {formatarReais(diario)}
                <small> por dia</small>
              </p>
            </div>
            <p className="texto-suave calculo-conta">
              {formatarReais(soma)} por mês ÷ {dias} dias = {formatarReais(Math.round(exato * 100) / 100)}
              <br />
              arredondado para cima de R$ 5 em R$ 5
            </p>
          </div>
          {doDiario.length === 0 ? (
            <p className="texto-suave">Marque as categorias do dia a dia (comida, gasolina…) como “entra no diário”.</p>
          ) : (
            <div className="rolagem">
              <table className="tabela tabela-diario">
                <thead>
                  <tr>
                    <th>Gasto do dia a dia</th>
                    <th className="valor">Média/mês</th>
                    <th className="valor">Por dia</th>
                    <th className="valor">Real/mês</th>
                    <th className="valor">Neste mês</th>
                  </tr>
                </thead>
                <tbody>
                  {doDiario.map((c) => {
                    const real = mediaReal.get(c.id);
                    const acima = real !== undefined && c.mediaMensal > 0 && real > c.mediaMensal;
                    return (
                      <tr key={c.id}>
                        <td>
                          <Link href={`/casal/categorias/${c.id}`}>{c.nome}</Link>
                        </td>
                        <td className="valor">{c.mediaMensal > 0 ? formatarReais(c.mediaMensal) : <span className="texto-suave">—</span>}</td>
                        <td className="valor">{formatarReais(Math.round((c.mediaMensal / dias) * 100) / 100)}</td>
                        <td className={`valor ${acima ? "texto-falta" : ""}`}>{real !== undefined ? formatarReais(real) : <span className="texto-suave">—</span>}</td>
                        <td className="valor">{formatarReais(gastoNoMes.get(c.id) ?? 0)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <th>Total</th>
                    <th className="valor">{formatarReais(soma)}</th>
                    <th className="valor">{formatarReais(diario)}</th>
                    <th className="valor"></th>
                    <th className="valor">{formatarReais(doDiario.reduce((t, c) => t + (gastoNoMes.get(c.id) ?? 0), 0))}</th>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          <p className="texto-suave calculo-nota">
            “Real/mês” é a média do que foi lançado nos últimos 3 meses completos (em vermelho quando passa da média
            planejada). Ajuste a média de cada categoria tocando no nome.
          </p>
        </section>
      )}

      <details className="editar-recolhido">
        <summary>
          <Icone nome="mais" tamanho={16} /> Nova categoria
        </summary>
        <FormularioCategoria />
      </details>

      <ListaCategorias titulo="Dia a dia (entra no diário)" categorias={doDiario} mediaReal={mediaReal} gastoNoMes={gastoNoMes} />
      <ListaCategorias
        titulo="Contas e outros gastos"
        categorias={categorias.filter((c) => c.tipo === "saida" && !c.diario)}
        mediaReal={mediaReal}
        gastoNoMes={gastoNoMes}
      />
      <ListaCategorias titulo="Entradas" categorias={categorias.filter((c) => c.tipo === "entrada")} mediaReal={mediaReal} gastoNoMes={gastoNoMes} />
    </>
  );
}
