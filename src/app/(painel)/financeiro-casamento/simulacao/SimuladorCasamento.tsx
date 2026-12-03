"use client";

import { useMemo, useState } from "react";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais, lerValor } from "@/lib/formato";
import { CATEGORIAS_CASAMENTO, PRAZO_PLANEJADO_PADRAO, type ResumoContrato } from "@/modulos/financeiro-casamento";
import {
  simularFinanceiroCasamento,
  type AmortizacaoSimulada,
  type NovoContratoSimulado,
} from "@/modulos/financeiro-projecao";
import { mesCurto, nomeDoMes } from "../../casal/componentes";

function lerNumero(texto: string): number {
  try {
    return texto.trim() ? lerValor(texto) : 0;
  } catch {
    return 0;
  }
}

/** Diferença com sinal e cor: menos desembolso é bom (verde). */
function Diferenca({ valor }: { valor: number }) {
  if (valor === 0) return <span className="texto-suave">—</span>;
  return (
    <span className={valor < 0 ? "texto-pago" : "texto-falta"}>
      {valor > 0 ? "+" : "−"}
      {formatarReais(Math.abs(valor))}
    </span>
  );
}

export function SimuladorCasamento({
  resumos,
  hoje,
  totalInvestido,
}: {
  resumos: ResumoContrato[];
  hoje: string;
  totalInvestido: number;
}) {
  const [incluirPlanejados, setIncluirPlanejados] = useState(false);
  const [amortizacoes, setAmortizacoes] = useState<AmortizacaoSimulada[]>([]);
  const [novos, setNovos] = useState<NovoContratoSimulado[]>([]);

  // Rascunho do pagamento extra.
  const abertos = resumos.filter(
    (r) => !r.quitado && r.saldo > 0 && (r.contrato.situacao === "em_aberto" || (incluirPlanejados && r.contrato.situacao === "planejado")),
  );
  const [contratoId, setContratoId] = useState("");
  const contratoEscolhido = abertos.find((r) => r.contrato.id === contratoId) ?? abertos[0];
  const [mesExtra, setMesExtra] = useState(hoje);
  const [extraTexto, setExtraTexto] = useState("");
  const [modo, setModo] = useState<"total" | "extra">("total");

  // Rascunho da cotação nova.
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("");
  const [totalTexto, setTotalTexto] = useState("");
  const [entradaTexto, setEntradaTexto] = useState("");
  const [mesInicio, setMesInicio] = useState(hoje);
  const [prazo, setPrazo] = useState(PRAZO_PLANEJADO_PADRAO);

  const r = useMemo(
    () => simularFinanceiroCasamento(resumos, hoje, { incluirPlanejados, amortizacoes, novosContratos: novos }),
    [resumos, hoje, incluirPlanejados, amortizacoes, novos],
  );
  const temMudanca = incluirPlanejados || amortizacoes.length > 0 || novos.length > 0;
  const nomeDe = (id: string) => resumos.find((x) => x.contrato.id === id)?.contrato.nome ?? "contrato";

  // O pagamento vai só até o prazo do contrato (vencido: só o mês atual).
  const prazoContrato = contratoEscolhido?.contrato.prazo ?? "";
  const dataMaxima = prazoContrato >= hoje ? prazoContrato : `${hoje.slice(0, 7)}-${new Date(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)), 0).getDate()}`;
  const quando = mesExtra > dataMaxima ? dataMaxima : mesExtra;

  function adicionarExtra() {
    const valor = lerNumero(extraTexto);
    if (valor <= 0 || !contratoEscolhido || !quando) return;
    const id = contratoEscolhido.contrato.id;
    setAmortizacoes((a) => [
      // Um "total do mês" substitui o que já havia naquele contrato e mês.
      ...a.filter((x) => modo !== "total" || x.contratoId !== id || x.mes.slice(0, 7) !== quando.slice(0, 7)),
      { contratoId: id, mes: quando, valorExtra: valor, modo },
    ]);
    setExtraTexto("");
  }

  function adicionarNovo() {
    const valorTotal = lerNumero(totalTexto);
    if (valorTotal <= 0 || !mesInicio) return;
    setNovos((n) => [
      ...n,
      { nome: nome.trim() || "Novo fornecedor", valorTotal, entrada: lerNumero(entradaTexto), mesInicio, prazo: prazo || mesInicio, categoria },
    ]);
    setNome("");
    setTotalTexto("");
    setEntradaTexto("");
  }

  // Só o último lançamento de cada contrato diz o que ficou pendente.
  const pendentes = [...new Map(r.amortizacoesAplicadas.map((a) => [a.contratoId, a])).values()]
    .filter((a) => a.pendente > 0)
    .map((a) => {
      const prazoMes = resumos.find((x) => x.contrato.id === a.contratoId)!.contrato.prazo.slice(0, 7);
      return { ...a, prazoMes: prazoMes > hoje.slice(0, 7) ? prazoMes : hoje.slice(0, 7) };
    });
  const atual = r.cronogramaAtual;
  const sim = r.cronogramaSimulado;
  const cobertura = sim.totalProjetado > 0 ? Math.min(100, Math.round((totalInvestido / sim.totalProjetado) * 100)) : 100;
  const titulo = !temMudanca
    ? "Situação atual"
    : r.economiaMediaMensal > 0
      ? "A média mensal cai"
      : r.economiaMediaMensal < 0
        ? "A média mensal sobe"
        : "Mesma média, outro ritmo";

  return (
    <div className="simulador">
      <section className="cartao formulario simulador-plano">
        <h2>Monte o cenário</h2>
        <label className="caixa">
          <input type="checkbox" checked={incluirPlanejados} onChange={(e) => setIncluirPlanejados(e.target.checked)} />
          Incluir itens planejados na projeção
        </label>

        <fieldset className="simulador-bloco">
          <legend>Pagamento num contrato</legend>
          {abertos.length === 0 ? (
            <p className="texto-suave">Nenhum contrato com saldo a pagar.</p>
          ) : (
            <>
              <label>
                Contrato
                <select value={contratoEscolhido?.contrato.id ?? ""} onChange={(e) => setContratoId(e.target.value)}>
                  {abertos.map((x) => (
                    <option key={x.contrato.id} value={x.contrato.id}>
                      {x.contrato.nome} (faltam {formatarReais(x.saldo)})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Como informar
                <select value={modo} onChange={(e) => setModo(e.target.value as "total" | "extra")}>
                  <option value="total">Valor total que vamos dar no mês</option>
                  <option value="extra">Extra além da parcela</option>
                </select>
              </label>
              <div className="campos-lado">
                <label>
                  {modo === "total" ? "Total que ainda vão dar no mês (R$)" : "Valor extra (R$)"}
                  <input value={extraTexto} onChange={(e) => setExtraTexto(e.target.value)} inputMode="decimal" placeholder="ex.: 5.000,00" />
                </label>
                <label>
                  Quando
                  <input type="date" value={quando} min={hoje} max={dataMaxima} onChange={(e) => setMesExtra(e.target.value)} />
                </label>
              </div>
              <button type="button" onClick={adicionarExtra} disabled={lerNumero(extraTexto) <= 0}>
                <Icone nome="mais" tamanho={16} /> Simular pagamento
              </button>
            </>
          )}
        </fieldset>

        <fieldset className="simulador-bloco">
          <legend>Novo fornecedor ou cotação</legend>
          <div className="campos-lado">
            <label>
              Nome
              <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="ex.: DJ, Florista" />
            </label>
            <label>
              Categoria
              <input value={categoria} onChange={(e) => setCategoria(e.target.value)} list="categorias-simulacao" placeholder="opcional" />
              <datalist id="categorias-simulacao">
                {CATEGORIAS_CASAMENTO.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
          </div>
          <div className="campos-lado">
            <label>
              Valor total (R$)
              <input value={totalTexto} onChange={(e) => setTotalTexto(e.target.value)} inputMode="decimal" placeholder="ex.: 4.500,00" />
            </label>
            <label>
              Entrada (R$)
              <input value={entradaTexto} onChange={(e) => setEntradaTexto(e.target.value)} inputMode="decimal" placeholder="opcional" />
            </label>
          </div>
          <div className="campos-lado">
            <label>
              Começa em
              <input type="date" value={mesInicio} min={hoje} onChange={(e) => setMesInicio(e.target.value)} />
            </label>
            <label>
              Quitar até
              <input type="date" value={prazo} min={mesInicio || hoje} onChange={(e) => setPrazo(e.target.value)} />
            </label>
          </div>
          <button type="button" onClick={adicionarNovo} disabled={lerNumero(totalTexto) <= 0}>
            <Icone nome="mais" tamanho={16} /> Pôr na simulação
          </button>
        </fieldset>

        {(amortizacoes.length > 0 || novos.length > 0) && (
          <ul className="plano-itens">
            {amortizacoes.map((a, n) => (
              <li key={`a${n}`}>
                <span>
                  <strong>{a.modo === "total" ? "Total do mês" : "Extra"} no {nomeDe(a.contratoId)}</strong>
                  <small className="texto-pago">
                    {formatarReais(a.valorExtra)} em {a.mes.length === 10 ? formatarData(a.mes) : nomeDoMes(a.mes)}
                  </small>
                </span>
                <button type="button" className="botao-icone" aria-label={`Tirar o pagamento no ${nomeDe(a.contratoId)}`} onClick={() => setAmortizacoes((x) => x.filter((_, k) => k !== n))}>
                  <Icone nome="fechar" tamanho={16} />
                </button>
              </li>
            ))}
            {novos.map((c, n) => (
              <li key={`n${n}`}>
                <span>
                  <strong>{c.nome}</strong>
                  <small className="texto-falta">
                    {formatarReais(c.valorTotal)}
                    {c.entrada ? ` (entrada ${formatarReais(c.entrada)})` : ""} de{" "}
                    {c.mesInicio.length === 10 ? formatarData(c.mesInicio) : mesCurto(c.mesInicio)} a{" "}
                    {c.prazo.length === 10 ? formatarData(c.prazo) : mesCurto(c.prazo.slice(0, 7))}
                  </small>
                </span>
                <button type="button" className="botao-icone" aria-label={`Tirar ${c.nome}`} onClick={() => setNovos((x) => x.filter((_, k) => k !== n))}>
                  <Icone nome="fechar" tamanho={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className={`cartao veredito veredito-casamento faixa-fundo-${temMudanca && r.economiaMediaMensal < 0 ? "atencao" : "bom"}`}
        aria-live="polite"
      >
        <span className="rotulo">Resultado</span>
        <h2>{titulo}</h2>
        <dl className="comparativo-veredito">
          <div>
            <dt>Média por mês</dt>
            <dd>
              {formatarReais(atual.mediaMensal)}
              {temMudanca && <> → <strong>{formatarReais(sim.mediaMensal)}</strong></>}
            </dd>
          </div>
          <div>
            <dt>Mês mais pesado</dt>
            <dd>
              {formatarReais(atual.picoMensal?.valor ?? 0)}
              {atual.picoMensal && <small> ({mesCurto(atual.picoMensal.mes)})</small>}
              {temMudanca && (
                <>
                  {" "}→ <strong>{formatarReais(sim.picoMensal?.valor ?? 0)}</strong>
                  {sim.picoMensal && <small> ({mesCurto(sim.picoMensal.mes)})</small>}
                </>
              )}
            </dd>
          </div>
          {pendentes.map((a) => (
            <div key={a.contratoId}>
              <dt>Pendente no fim do prazo ({mesCurto(a.prazoMes)})</dt>
              <dd className="texto-falta">
                {a.nome}: <strong>{formatarReais(a.pendente)}</strong>
              </dd>
            </div>
          ))}
          {r.amortizacoesAplicadas.filter((a) => a.pendente === 0).map((a, n) => (
            <div key={n}>
              <dt>Parcela do {a.nome} depois de {mesCurto(a.mes)}</dt>
              <dd>
                {formatarReais(a.parcelaAntes)} → <strong>{a.parcelaDepois > 0 ? formatarReais(a.parcelaDepois) : "quitado"}</strong>
                {a.valorExtraAplicado !== 0 && a.parcelaDepois > 0 && (
                  <small> nos {a.mesesSeguintes} {a.mesesSeguintes === 1 ? "mês seguinte" : "meses seguintes"}</small>
                )}
              </dd>
            </div>
          ))}
          {temMudanca && (
            <div>
              <dt>Total comprometido</dt>
              <dd>
                <strong>{formatarReais(r.novoTotalComprometido)}</strong>
              </dd>
            </div>
          )}
        </dl>
        <p>
          As caixinhas para o casamento ({formatarReais(totalInvestido)}) cobrem <strong>{cobertura}%</strong> dos{" "}
          {formatarReais(sim.totalProjetado)} a pagar{temMudanca ? " com a simulação" : ""}.
        </p>
      </section>

      <section className="cartao simulador-meses">
        <h2 className="titulo-grupo">Mês a mês</h2>
        {r.comparativoMeses.length === 0 ? (
          <p className="texto-suave">Nada a pagar daqui para a frente.</p>
        ) : (
          <div className="rolagem">
            <table className="tabela tabela-simulacao">
              <thead>
                <tr>
                  <th>Mês</th>
                  <th className="valor">Desembolso atual</th>
                  <th className="valor">Com a simulação</th>
                  <th className="valor">Diferença</th>
                  <th className="valor">Saldo devedor fim do mês</th>
                </tr>
              </thead>
              <tbody>
                {r.comparativoMeses.map((m) => (
                  <tr key={m.mes}>
                    <td>{mesCurto(m.mes)}</td>
                    <td className="valor">{formatarReais(m.atual)}</td>
                    <td className="valor">{formatarReais(m.simulado)}</td>
                    <td className="valor">
                      <Diferenca valor={m.diferenca} />
                    </td>
                    <td className="valor">{formatarReais(m.saldoDevedorSimulado)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pendentes.map((a) => (
          <p key={a.contratoId} className="texto-falta">
            Pendente no fim do prazo ({mesCurto(a.prazoMes)}) em {a.nome}: <strong>{formatarReais(a.pendente)}</strong>
          </p>
        ))}
        <p className="texto-suave">
          “Atual” são só os contratos fechados, como estão hoje. Um pagamento informado num mês reparte o saldo que sobra
          pelos meses seguintes até o prazo.
        </p>
      </section>
    </div>
  );
}
