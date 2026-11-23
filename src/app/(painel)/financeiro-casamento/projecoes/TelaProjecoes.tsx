"use client";

import Link from "next/link";
import { useState } from "react";
import { Colunas, TabelaDados } from "@/componentes/Graficos";
import { Fichas } from "@/componentes/PilulaDeslizante";
import { formatarReais } from "@/lib/formato";
import type { CronogramaCasamento } from "@/modulos/financeiro-projecao";
import { mesCurto, nomeDoMes } from "../../casal/componentes";

export function TelaProjecoes({
  hoje,
  fechados,
  comPlanejados,
  temPlanejados,
  totalInvestido,
}: {
  hoje: string;
  /** Só os contratos fechados. */
  fechados: CronogramaCasamento;
  /** Contratos fechados + itens planejados. */
  comPlanejados: CronogramaCasamento;
  temPlanejados: boolean;
  /** Soma das caixinhas/investimentos do casal hoje. */
  totalInvestido: number;
}) {
  const [incluir, setIncluir] = useState(false);
  const c = incluir ? comPlanejados : fechados;
  const mesAtual = hoje.slice(0, 7);
  const cobertura = c.totalProjetado > 0 ? Math.min(100, Math.round((totalInvestido / c.totalProjetado) * 100)) : 100;

  return (
    <>
      {/* faixa que rola para o lado no celular, sem empurrar a página */}
      <div className="filtros-fichas">
        <Fichas rotulo="O que entra na projeção">
          <button type="button" className="ficha" aria-pressed={!incluir} onClick={() => setIncluir(false)}>
            Só contratos fechados
          </button>
          <button type="button" className="ficha" aria-pressed={incluir} onClick={() => setIncluir(true)} disabled={!temPlanejados}>
            Com itens planejados
          </button>
        </Fichas>
      </div>

      {c.meses.length === 0 ? (
        <p className="vazio">
          Nada a pagar daqui para a frente. {incluir ? "" : "Contratos em aberto aparecem aqui mês a mês."}{" "}
          <Link href="/financeiro-casamento">Ver contratos</Link>
        </p>
      ) : (
        <>
          <div className="indicadores indicadores-tres">
            <div className="indicador indicador-ouro">
              <span className="indicador-rotulo">Média por mês</span>
              <strong className="indicador-valor">{formatarReais(c.mediaMensal)}</strong>
              <span className="indicador-nota">
                até {nomeDoMes(c.meses.at(-1)!.mes)} ({c.meses.length} {c.meses.length === 1 ? "mês" : "meses"})
              </span>
            </div>
            <div className="indicador indicador-pk">
              <span className="indicador-rotulo">Mês mais pesado</span>
              <strong className="indicador-valor">{formatarReais(c.picoMensal?.valor ?? 0)}</strong>
              <span className="indicador-nota">{c.picoMensal ? nomeDoMes(c.picoMensal.mes) : ""}</span>
            </div>
            <div className={`indicador ${cobertura >= 100 ? "indicador-pago" : "indicador-falta"}`}>
              <span className="indicador-rotulo">Cobertura das caixinhas</span>
              <strong className="indicador-valor">{cobertura}%</strong>
              <span className="indicador-nota">
                {formatarReais(totalInvestido)} guardados de {formatarReais(c.totalProjetado)} a pagar
              </span>
            </div>
          </div>

          <section className="cartao" aria-label="Desembolso mês a mês">
            <h2 className="titulo-grupo">Desembolso mês a mês</h2>
            <Colunas
              formato="reais"
              serie="serie-2"
              rotuloValor="previstos no mês"
              dados={c.meses.map((m) => ({ rotulo: mesCurto(m.mes), titulo: nomeDoMes(m.mes), valor: m.totalMes, destaque: m.mes === mesAtual }))}
            />
            <TabelaDados
              cabecalho={["Mês", "Previsto no mês", "Saldo devedor no fim"]}
              linhas={c.meses.map((m) => [nomeDoMes(m.mes), formatarReais(m.totalMes), formatarReais(m.saldoDevedorFimMes)])}
            />
          </section>

          <h2 className="titulo-grupo">Cronograma</h2>
          <div className="dias-casal meses-casamento" role="table" aria-label="Cronograma de pagamentos do casamento">
            <div className="dia-linha dia-cabeca" role="row">
              <span role="columnheader">Mês</span>
              <span role="columnheader">Itens</span>
              <span role="columnheader">Previsto</span>
              <span role="columnheader">Saldo devedor</span>
            </div>
            {c.meses.map((m) => (
              <details key={m.mes} className={`dia${m.mes === mesAtual ? " dia-hoje" : ""}`}>
                <summary className="dia-linha" role="row">
                  <span className="dia-num">
                    <strong>{mesCurto(m.mes)}</strong>
                    {m.mes === mesAtual && <small>este mês</small>}
                  </span>
                  <span className="dia-mov texto-suave">
                    {m.itens.length} {m.itens.length === 1 ? "item" : "itens"}
                  </span>
                  <span className="dia-diario texto-falta">{formatarReais(m.totalMes)}</span>
                  <span className="dia-diario">{formatarReais(m.saldoDevedorFimMes)}</span>
                </summary>
                <div className="dia-detalhe">
                  <ul>
                    {m.itens.map((i) => (
                      <li key={i.id}>
                        <Link href={`/financeiro-casamento/${i.id}`} className="item-dia">
                          <span>
                            {i.nome}
                            <small> · {i.categoria}</small>
                            {i.situacao === "planejado" && <small className="etiqueta etiqueta-planejado">planejado</small>}
                          </span>
                          <span className="texto-falta">− {formatarReais(i.valor)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <p className="dia-explica texto-suave">
                    Total previsto em {nomeDoMes(m.mes)}: {formatarReais(m.totalMes)} · acumulado {formatarReais(m.acumuladoProjetado)}
                  </p>
                </div>
              </details>
            ))}
          </div>
          <p className="texto-suave rodape-casal">
            Previsão: o que já foi pago no mês atual reduz o saldo, mas o mês só sai da conta quando termina. Prazo vencido
            com saldo entra inteiro neste mês.
          </p>
        </>
      )}
    </>
  );
}
