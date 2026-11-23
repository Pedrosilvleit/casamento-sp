import Link from "next/link";
import { BarraSegmentada, Medidor, TabelaDados } from "@/componentes/Graficos";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { lerTetoCasamento } from "@/modulos/casal";
import { categoriaDoContrato, orcadoEfetivo, resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { analisarOrcamentoCasamento } from "@/modulos/financeiro-projecao";
import { FormularioTeto } from "../Formularios";

export const metadata = { title: "Orçamento · Casamento S&P" };

function Tile({ rotulo, valor, nota, classe }: { rotulo: string; valor: string; nota?: string; classe: string }) {
  return (
    <div className={`indicador ${classe}`}>
      <span className="indicador-rotulo">{rotulo}</span>
      <strong className="indicador-valor">{valor}</strong>
      {nota && <span className="indicador-nota">{nota}</span>}
    </div>
  );
}

/** Desvio de uma categoria: economia (verde), estouro (vermelho) ou no alvo. */
function Desvio({ valor }: { valor: number }) {
  if (valor === 0) return <span className="etiqueta">no orçado</span>;
  return valor > 0 ? (
    <span className="etiqueta selo-economia">−{formatarReais(valor)}</span>
  ) : (
    <span className="etiqueta selo-estouro">+{formatarReais(-valor)}</span>
  );
}

export default async function PaginaOrcamento() {
  await exigirUsuario();
  const planilha = obterPlanilha();
  const [{ resumos }, teto] = await Promise.all([resumirFinanceiro(planilha, hojeIso()), lerTetoCasamento(planilha)]);
  const o = analisarOrcamentoCasamento(resumos, teto);
  const planejados = resumos.filter((r) => r.contrato.situacao === "planejado");
  const meta = o.teto > 0 ? o.teto : o.totalOrcado;
  const estouro = o.folgaDoTeto < 0;

  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Financeiro · Casamento</p>
          <h1>Orçamento</h1>
        </div>
      </header>

      <details className="editar-recolhido">
        <summary>
          <Icone nome="editar" tamanho={16} /> {o.teto > 0 ? `Teto do casamento: ${formatarReais(o.teto)}` : "Definir o teto do casamento"}
        </summary>
        <FormularioTeto teto={o.teto} />
      </details>

      {resumos.length === 0 ? (
        <p className="vazio">
          Nenhum contrato ou item planejado ainda. Comece em <Link href="/financeiro-casamento/novo">Novo contrato</Link>.
        </p>
      ) : (
        <>
          <section className="cartao orcamento-saude" aria-label="Saúde do orçamento">
            <h2 className="titulo-grupo">Saúde do orçamento</h2>
            <div className="indicadores">
              <Tile rotulo={o.teto > 0 ? "Teto" : "Orçado"} valor={formatarReais(meta)} classe="indicador-ouro" nota={o.teto > 0 ? `orçado ${formatarReais(o.totalOrcado)}` : "sem teto definido"} />
              <Tile rotulo="Comprometido" valor={formatarReais(o.totalComprometido)} classe="indicador-pk" nota="contratado + planejado" />
              <Tile rotulo="Já pago" valor={formatarReais(o.totalPago)} classe="indicador-pago" />
              <Tile
                rotulo={estouro ? "Estouro da meta" : "Folga da meta"}
                valor={formatarReais(Math.abs(o.folgaDoTeto))}
                classe={estouro ? "indicador-falta" : "indicador-pago"}
              />
            </div>
            <BarraSegmentada
              formato="reais"
              partes={[
                { rotulo: "Pago", valor: o.totalPago, classe: "serie-3" },
                { rotulo: "Falta dos contratos", valor: o.totalFaltaContratos, classe: "serie-2" },
                { rotulo: "Planejado", valor: o.totalPlanejadoPendente, classe: "serie-neutra" },
              ]}
            />
            {o.economiaLiquidaContratos !== 0 && (
              <p className="texto-suave">
                Nos contratos fechados com valor orçado:{" "}
                <strong className={o.economiaLiquidaContratos > 0 ? "texto-pago" : "texto-falta"}>
                  {o.economiaLiquidaContratos > 0
                    ? `economia de ${formatarReais(o.economiaLiquidaContratos)}`
                    : `${formatarReais(-o.economiaLiquidaContratos)} acima do orçado`}
                </strong>
                .
              </p>
            )}
          </section>

          <section className="cartao" aria-label="Orçado e comprometido por categoria">
            <h2 className="titulo-grupo">Orçado × comprometido</h2>
            <ul className="lista-medidores lista-orcamento">
              {o.porCategoria.map((c) => (
                <li key={c.categoria}>
                  <span className="medidor-nome">{c.categoria}</span>
                  <Medidor
                    valor={c.comprometido}
                    total={c.orcado}
                    formato="reais"
                    titulo={c.categoria}
                    classe={c.desvio < 0 ? "serie-2" : "medidor-pago"}
                  />
                  <span className="medidor-numero">
                    <Desvio valor={c.desvio} />
                  </span>
                </li>
              ))}
            </ul>
            <p className="texto-suave">A barra é o comprometido sobre o orçado; o selo mostra a economia (−) ou o estouro (+).</p>
            <TabelaDados
              cabecalho={["Categoria", "Orçado", "Contratado", "Planejado", "Pago", "Falta", "Desvio"]}
              linhas={o.porCategoria.map((c) => [
                c.categoria,
                formatarReais(c.orcado),
                formatarReais(c.contratado),
                formatarReais(c.planejado),
                formatarReais(c.pago),
                formatarReais(c.falta),
                formatarReais(c.desvio),
              ])}
            />
          </section>

          <div className="titulo-grupo-linha">
            <h2 className="titulo-grupo">
              Itens planejados <span>{planejados.length}</span>
            </h2>
            <Link href="/financeiro-casamento/novo" className="botao secundario botao-pequeno">
              <Icone nome="mais" tamanho={16} /> Planejar item
            </Link>
          </div>
          {planejados.length === 0 ? (
            <p className="vazio">
              Nada planejado. Cadastre o que ainda não tem contrato (vestido, alianças, lua de mel…) com a situação
              “Planejado”.
            </p>
          ) : (
            <ul className="lista-pagamentos cartao">
              {planejados.map((r) => (
                <li key={r.contrato.id}>
                  <Link href={`/financeiro-casamento/${r.contrato.id}`} className="pagamento-linha">
                    <span className="pagamento-data">
                      <strong>{r.contrato.nome}</strong>
                      <small>
                        {categoriaDoContrato(r.contrato)} · até {formatarData(r.contrato.prazo)}
                      </small>
                    </span>
                    <span className="etiqueta etiqueta-planejado">{formatarReais(orcadoEfetivo(r.contrato))}</span>
                    <Icone nome="editar" tamanho={16} className="pagamento-editar" />
                  </Link>
                </li>
              ))}
              <li className="pagamento-total">
                <span>Total planejado</span>
                <strong>{formatarReais(o.totalPlanejadoPendente)}</strong>
              </li>
            </ul>
          )}
        </>
      )}
    </>
  );
}
