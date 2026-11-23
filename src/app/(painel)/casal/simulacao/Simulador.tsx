"use client";

import { useMemo, useState } from "react";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais, lerValor } from "@/lib/formato";
import {
  dataDoFixo,
  faixaDoSaldo,
  simular,
  somarMeses,
  type DadosCalculo,
  type FormaPlano,
  type ItemPlano,
  type TipoMovimento,
} from "@/modulos/casal-calculo";
import type { DadosCiclo } from "@/modulos/casal-ciclo";
import { CartaoCiclo, type OpcaoMarco } from "../CartaoCiclo";
import { mesCurto, nomeDoMes, Saldo } from "../componentes";
import { Fichas } from "@/componentes/PilulaDeslizante";

const HORIZONTES = [6, 12, 24];

const FORMAS: { valor: FormaPlano; rotulo: string }[] = [
  { valor: "unico", rotulo: "Uma vez" },
  { valor: "parcelado", rotulo: "Parcelado" },
  { valor: "mensal", rotulo: "Todo mês" },
];

function lerNumero(texto: string): number {
  try {
    return texto.trim() ? lerValor(texto) : 0;
  } catch {
    return 0;
  }
}

/**
 * Item do plano na tela: o aumento de salário guarda um resumo próprio ("R$ 3.000 → R$ 4.000").
 * `origem: "casamento"` marca as parcelas que vieram dos contratos do Financeiro Casamento.
 */
export type ItemTela = ItemPlano & { resumo?: string; origem?: "casamento" };

/** Sem fim cadastrado no salário, o aumento vale por 5 anos (cobre qualquer período da tabela). */
const MESES_DO_AUMENTO = 60;

function descreverItem(i: ItemTela): string {
  if (i.resumo) return i.resumo;
  const valor = formatarReais(i.valor);
  if (i.forma === "unico") return `${valor} em ${formatarData(i.inicio)}`;
  if (i.forma === "parcelado") return `${valor} em ${i.vezes}x de ${formatarReais(i.valor / i.vezes)} a partir de ${formatarData(i.inicio)}`;
  return `${valor} por mês, ${i.vezes} meses a partir de ${formatarData(i.inicio)}`;
}

/** Simulação: parte do estado atual e mostra, mês a mês, o saldo sem e com o plano. */
export function Simulador({
  dados,
  diarioAtual,
  reserva,
  marcoId,
  opcoesMarco,
  compromissosCasamento = [],
}: {
  dados: DadosCalculo;
  diarioAtual: number;
  /** Reserva mínima e marco salvos: o ciclo da simulação usa os mesmos da tela de Investimentos. */
  reserva: number;
  marcoId: string;
  opcoesMarco: OpcaoMarco[];
  /** Parcelas que faltam dos contratos do casamento, prontas para entrar no plano com um toque. */
  compromissosCasamento?: ItemTela[];
}) {
  const [horizonte, setHorizonte] = useState(12);
  const [plano, setPlano] = useState<ItemTela[]>([]);
  const [diarioTexto, setDiarioTexto] = useState("");

  // Rascunho do item que está sendo montado.
  const [descricao, setDescricao] = useState("");
  const [tipo, setTipo] = useState<TipoMovimento | "guardar" | "aumento">("saida");
  const [forma, setForma] = useState<FormaPlano>("unico");
  const [valorTexto, setValorTexto] = useState("");
  const [inicio, setInicio] = useState(dados.hoje > dados.dataInicial ? dados.hoje : dados.dataInicial);
  const [vezes, setVezes] = useState(10);

  // Aumento de salário: os salários são as entradas fixas que valem hoje ou mais para frente.
  const mesAtual = dados.hoje.slice(0, 7);
  const salarios = useMemo(
    () => dados.fixos.filter((f) => f.tipo === "entrada" && (!f.fim || f.fim >= mesAtual)),
    [dados.fixos, mesAtual],
  );
  const [salarioId, setSalarioId] = useState("");
  const [mesAumentoTexto, setMesAumentoTexto] = useState("");
  const salario = salarios.find((f) => f.id === salarioId) ?? salarios[0];
  // Por padrão, o aumento começa no próximo pagamento do salário.
  const proximoPagamento = salario
    ? dataDoFixo(salario, mesAtual) >= dados.hoje
      ? mesAtual
      : somarMeses(mesAtual, 1)
    : mesAtual;
  const mesAumento = mesAumentoTexto || proximoPagamento;

  const fimDoHorizonte = useMemo(() => {
    // O mês atual entra como ponto de partida; o período termina "horizonte" meses depois dele
    // (ex.: em nov/2026, 12 meses vão até nov/2027).
    const mes = somarMeses(dados.hoje.slice(0, 7), horizonte);
    return `${somarMeses(mes, 1)}-01`;
  }, [dados.hoje, horizonte]);

  const diarioPorDia = diarioTexto.trim() ? lerNumero(diarioTexto) : undefined;
  const resultado = useMemo(() => {
    const ate = new Date(Date.parse(`${fimDoHorizonte}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    return simular({ ...dados, ate: ate < dados.ate ? ate : dados.ate }, plano, { diarioPorDia });
  }, [dados, plano, diarioPorDia, fimDoHorizonte]);

  // Mesmo cálculo da tela de Investimentos, mas sobre o saldo com o plano (recalcula a cada mudança).
  const dadosCiclo = useMemo<DadosCiclo>(
    () => ({
      dias: resultado.diasComPlano,
      fixos: dados.fixos,
      lancamentos: dados.lancamentos,
      movimentos: dados.movimentos,
      reserva,
      marcoId,
    }),
    [resultado, dados, reserva, marcoId],
  );

  const temMudanca = plano.length > 0 || diarioPorDia !== undefined;
  const valorRascunho = lerNumero(valorTexto);

  function adicionar() {
    if (tipo === "aumento") {
      if (valorRascunho <= 0 || !salario || !mesAumento) return;
      const ultimoMes = salario.fim || somarMeses(mesAumento, MESES_DO_AUMENTO - 1);
      const [a1, m1] = mesAumento.split("-").map(Number);
      const [a2, m2] = ultimoMes.split("-").map(Number);
      const meses = (a2 - a1) * 12 + (m2 - m1) + 1;
      if (meses <= 0) return;
      setPlano((p) => [
        ...p,
        {
          descricao: `Aumento: ${salario.descricao}`,
          tipo: "entrada",
          valor: valorRascunho,
          inicio: dataDoFixo(salario, mesAumento),
          forma: "mensal",
          vezes: meses,
          resumo: `${formatarReais(salario.valor)} → ${formatarReais(salario.valor + valorRascunho)} por mês a partir de ${nomeDoMes(mesAumento)}`,
        },
      ]);
      setValorTexto("");
      return;
    }
    if (valorRascunho <= 0 || !inicio) return;
    setPlano((p) => [
      ...p,
      {
        descricao: descricao.trim() || (tipo === "guardar" ? "Guardar na caixinha" : tipo === "saida" ? "Gasto planejado" : "Entrada extra"),
        tipo: tipo === "guardar" ? "saida" : tipo,
        valor: valorRascunho,
        inicio,
        forma,
        vezes: forma === "unico" ? 1 : Math.max(1, vezes),
      },
    ]);
    setDescricao("");
    setValorTexto("");
  }

  const r = resultado;
  const negativo = r.primeiroNegativo !== null;
  const titulo = !temMudanca
    ? "Situação atual"
    : negativo
      ? "Não fecha"
      : r.faixa === "atencao"
        ? "Dá, mas fica apertado"
        : "Viável";

  return (
    <div className="simulador">
      <section className="cartao formulario simulador-plano">
        <h2>Monte o plano</h2>
        <fieldset className="escolha escolha-tipo">
          <legend>É</legend>
          <label>
            <input type="radio" checked={tipo === "saida"} onChange={() => setTipo("saida")} />
            <span><strong>Gasto</strong><small>compra, viagem, parcela</small></span>
          </label>
          <label>
            <input type="radio" checked={tipo === "entrada"} onChange={() => setTipo("entrada")} />
            <span><strong>Entrada</strong><small>bônus, 13º, renda extra</small></span>
          </label>
          <label>
            <input type="radio" checked={tipo === "guardar"} onChange={() => setTipo("guardar")} />
            <span><strong>Guardar</strong><small>caixinha, CDB (sai da conta)</small></span>
          </label>
          <label>
            <input type="radio" checked={tipo === "aumento"} onChange={() => setTipo("aumento")} />
            <span><strong>Aumento de salário</strong><small>salário novo todo mês</small></span>
          </label>
        </fieldset>
        {tipo === "aumento" ? (
          salario ? (
            <>
              {salarios.length > 1 && (
                <label>
                  Qual salário
                  <select value={salario.id} onChange={(e) => setSalarioId(e.target.value)}>
                    {salarios.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.descricao} ({formatarReais(f.valor)})
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <p className="texto-suave">
                {salarios.length === 1 && <>{salario.descricao}: </>}hoje <strong>{formatarReais(salario.valor)}</strong> por mês, todo dia {salario.dia}.
              </p>
              <label>
                Valor do aumento (R$)
                <input value={valorTexto} onChange={(e) => setValorTexto(e.target.value)} inputMode="decimal" placeholder="ex.: 1.000,00" />
              </label>
              <label>
                A partir de
                <input type="month" value={mesAumento} min={mesAtual} onChange={(e) => setMesAumentoTexto(e.target.value)} />
              </label>
              {valorRascunho > 0 && (
                <p className="texto-suave">
                  Salário novo: <strong>{formatarReais(salario.valor + valorRascunho)}</strong> por mês.
                </p>
              )}
            </>
          ) : (
            <p className="texto-suave">
              Nenhum salário cadastrado. Cadastre o salário como entrada nas contas fixas do Dia a dia para simular um aumento.
            </p>
          )
        ) : (
        <>
        <label>
          O quê
          <input value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="ex.: Lua de mel, Geladeira nova" />
        </label>
        <Fichas rotulo="Forma">
          {FORMAS.map((f) => (
            <button key={f.valor} type="button" className="ficha" aria-pressed={forma === f.valor} onClick={() => setForma(f.valor)}>
              {f.rotulo}
            </button>
          ))}
        </Fichas>
        <div className="campos-lado">
          <label>
            {forma === "parcelado" ? "Valor total (R$)" : forma === "mensal" ? "Valor por mês (R$)" : "Valor (R$)"}
            <input value={valorTexto} onChange={(e) => setValorTexto(e.target.value)} inputMode="decimal" placeholder="ex.: 6.000,00" />
          </label>
          {forma !== "unico" && (
            <label>
              {forma === "parcelado" ? "Parcelas" : "Meses"}
              <input type="number" min={1} max={120} value={vezes} onChange={(e) => setVezes(Number(e.target.value))} />
            </label>
          )}
        </div>
        <label>
          {forma === "unico" ? "Quando" : "Primeira vez em"}
          <input type="date" value={inicio} min={dados.hoje} onChange={(e) => setInicio(e.target.value)} />
        </label>
        {forma === "parcelado" && valorRascunho > 0 && vezes > 0 && (
          <p className="texto-suave">{vezes}x de {formatarReais(valorRascunho / vezes)}</p>
        )}
        </>
        )}
        <button type="button" onClick={adicionar} disabled={valorRascunho <= 0 || (tipo === "aumento" && !salario)}>
          <Icone nome="mais" tamanho={16} /> Pôr no plano
        </button>

        {compromissosCasamento.length > 0 && !plano.some((i) => i.origem === "casamento") && (
          <button type="button" className="secundario" onClick={() => setPlano((p) => [...p, ...compromissosCasamento])}>
            <Icone nome="mais" tamanho={16} /> Incluir parcelas dos contratos do casamento
          </button>
        )}

        <details className="editar-recolhido simulador-diario">
          <summary>E se o diário fosse diferente?</summary>
          <label>
            Diário por dia (R$) <span className="opcional">hoje: {formatarReais(diarioAtual)}</span>
            <input value={diarioTexto} onChange={(e) => setDiarioTexto(e.target.value)} inputMode="decimal" placeholder={String(diarioAtual).replace(".", ",")} />
          </label>
        </details>

        {plano.length > 0 && (
          <ul className="plano-itens">
            {plano.map((i, n) => (
              <li key={n}>
                <span>
                  <strong>{i.descricao}</strong>
                  <small className={i.tipo === "entrada" ? "texto-pago" : "texto-falta"}>
                    {i.tipo === "entrada" ? "+ " : "− "}
                    {descreverItem(i)}
                  </small>
                </span>
                <button type="button" className="botao-icone" aria-label={`Tirar ${i.descricao}`} onClick={() => setPlano((p) => p.filter((_, k) => k !== n))}>
                  <Icone nome="fechar" tamanho={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`cartao veredito faixa-fundo-${temMudanca ? r.faixa : faixaDoSaldo(r.menorSaldoBase.valor)}`} aria-live="polite">
        <span className="rotulo">Resultado</span>
        <h2>{titulo}</h2>
        {temMudanca ? (
          negativo ? (
            <p>
              Com o plano, o saldo fica negativo a partir de <strong>{formatarData(r.primeiroNegativo!)}</strong> e chega a{" "}
              <strong>{formatarReais(r.menorSaldo.valor)}</strong> em {formatarData(r.menorSaldo.data)}.
            </p>
          ) : (
            <p>
              O ponto mais baixo do saldo seria <strong>{formatarReais(r.menorSaldo.valor)}</strong> em{" "}
              {formatarData(r.menorSaldo.data)} (sem o plano: {formatarReais(r.menorSaldoBase.valor)}).
            </p>
          )
        ) : (
          <p>
            Monte um plano ao lado. Sem mudanças, o ponto mais baixo nos próximos {horizonte} meses é{" "}
            <strong>{formatarReais(r.menorSaldoBase.valor)}</strong> em {formatarData(r.menorSaldoBase.data)}.
          </p>
        )}
        {temMudanca && (
          <p className="veredito-diferenca">
            No fim de {nomeDoMes(r.comPlano.at(-1)?.mes ?? dados.hoje.slice(0, 7))} (último mês do período escolhido na tabela abaixo):{" "}
            <strong>{r.diferencaFinal >= 0 ? "+" : ""}{formatarReais(r.diferencaFinal)}</strong> em relação a não fazer o plano.
          </p>
        )}
      </section>

      <CartaoCiclo dados={dadosCiclo} hoje={dados.hoje} opcoesMarco={opcoesMarco} marcoId={marcoId} simulado={temMudanca} />

      <section className="cartao simulador-meses">
        <div className="titulo-grupo-linha">
          <h2 className="titulo-grupo">Saldo no fim de cada mês</h2>
          <Fichas rotulo="Período">
            {HORIZONTES.map((h) => (
              <button key={h} type="button" className="ficha" aria-pressed={horizonte === h} onClick={() => setHorizonte(h)}>
                {h} meses
              </button>
            ))}
          </Fichas>
        </div>
        <div className="rolagem">
          <table className="tabela tabela-simulacao">
            <thead>
              <tr>
                <th>Mês</th>
                <th className="valor">Sem o plano</th>
                {temMudanca && <th className="valor">Com o plano</th>}
                {temMudanca && <th className="valor">Diferença</th>}
              </tr>
            </thead>
            <tbody>
              {r.base.map((m, i) => {
                const c = r.comPlano[i];
                const dif = c ? Math.round((c.saldoFinal - m.saldoFinal) * 100) / 100 : 0;
                return (
                  <tr key={m.mes}>
                    <td>{mesCurto(m.mes)}</td>
                    <td className="valor"><Saldo valor={m.saldoFinal} faixa={m.faixa} /></td>
                    {temMudanca && <td className="valor">{c && <Saldo valor={c.saldoFinal} faixa={c.faixa} />}</td>}
                    {temMudanca && (
                      <td className={`valor ${dif < 0 ? "texto-falta" : dif > 0 ? "texto-pago" : "texto-suave"}`}>
                        {dif === 0 ? "—" : `${dif > 0 ? "+" : ""}${formatarReais(dif)}`}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="texto-suave">
          Parte do saldo de hoje, das contas fixas, dos lançamentos já agendados e do diário. Nada aqui é gravado.
        </p>
      </section>
    </div>
  );
}
