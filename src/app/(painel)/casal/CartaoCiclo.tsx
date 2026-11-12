"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Formulario } from "@/componentes/Formulario";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais, lerValor } from "@/lib/formato";
import { faixaDoSaldo } from "@/modulos/casal-calculo";
import {
  analisarCiclo,
  avaliarAporte,
  melhorDiaParaGuardar,
  type DadosCiclo,
  type DicaDeQuandoGuardar,
  type ResultadoCiclo,
} from "@/modulos/casal-ciclo";
import { salvarAjustesCicloAcao } from "./acoes";
import { Fichas } from "@/componentes/PilulaDeslizante";

export interface OpcaoMarco {
  id: string;
  descricao: string;
  dia: number;
}

const campoValor = (v: number) => (v ? v.toFixed(2).replace(".", ",") : "");

export function lerNumero(texto: string): number {
  try {
    return texto.trim() ? lerValor(texto) : 0;
  } catch {
    return 0;
  }
}

/** O ciclo que começa no dia escolhido para guardar (antes de hoje vale hoje). */
export function useCiclo(dados: DadosCiclo, hoje: string, quando: string): ResultadoCiclo {
  return useMemo(() => analisarCiclo({ ...dados, hoje: quando && quando > hoje ? quando : hoje }), [dados, hoje, quando]);
}

/**
 * Alerta de um aporte: amarelo se fura a reserva; vermelho se a conta fica negativa antes da
 * próxima entrada; verde se está tudo certo. Usado no cartão do ciclo e no formulário de aporte.
 */
export function AvisoAporte({ ciclo, valor }: { ciclo: ResultadoCiclo; valor: number }) {
  if (valor <= 0 || ciclo.situacao !== "ok") return null;
  const a = avaliarAporte(ciclo, valor, ciclo.hoje);
  if (!a.noCiclo || !a.menorDepois) return null;
  if (a.menorDepois.saldo < 0) {
    return (
      <p className="alerta alerta-aporte" role="alert">
        <Icone nome="alerta" tamanho={16} />
        <span>
          Com {formatarReais(valor)} a conta fica <strong>negativa</strong> a partir de {formatarData(a.primeiroNegativo!)} e
          chega a <strong>{formatarReais(a.menorDepois.saldo)}</strong> em {formatarData(a.menorDepois.data)}, antes da
          próxima entrada.
        </span>
      </p>
    );
  }
  if (a.abaixoDaReserva) {
    return (
      <p className="aviso-aporte" role="status">
        O saldo mais baixo fica em {formatarReais(a.menorDepois.saldo)} ({formatarData(a.menorDepois.data)}), abaixo da
        reserva de {formatarReais(ciclo.reserva)}.
      </p>
    );
  }
  return (
    <p className="aviso-aporte aviso-aporte-ok" role="status">
      Tudo certo: o saldo mais baixo fica em {formatarReais(a.menorDepois.saldo)} ({formatarData(a.menorDepois.data)}).
    </p>
  );
}

/** Pop-up com a dica de quando começar a guardar neste ciclo. */
function JanelaDica({
  dica,
  hoje,
  aoUsar,
  aoFechar,
}: {
  dica: DicaDeQuandoGuardar | null;
  hoje: string;
  aoUsar: (data: string) => void;
  aoFechar: () => void;
}) {
  const fechar = useRef<HTMLButtonElement>(null);
  useEffect(() => fechar.current?.focus(), []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && aoFechar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aoFechar]);

  const m = dica?.melhor;
  const entrada = m?.ciclo.proximaEntrada;
  // No <body>: dentro da página, a animação de entrada prenderia a janela ao cartão.
  return createPortal(
    <div className="fundo-janela" onClick={(e) => e.target === e.currentTarget && aoFechar()}>
      <div className="janela janela-dica" role="dialog" aria-modal="true" aria-labelledby="dica-titulo">
        <span className="janela-icone" aria-hidden="true">
          <Icone nome="dica" tamanho={26} />
        </span>
        <h2 id="dica-titulo">Quando guardar?</h2>
        {dica && m ? (
          <p>
            O melhor dia neste ciclo é <strong>{m.data === hoje ? "hoje" : formatarData(m.data)}</strong>
            {dica.ehDiaDeEntrada ? ", quando o dinheiro entra" : ""}: dá para guardar até{" "}
            <strong>{formatarReais(m.sugestao)}</strong> sem a conta ficar abaixo da reserva até{" "}
            {entrada ? formatarData(m.ciclo.fim) : "a entrada seguinte"}.
            {m.data !== hoje && (dica.hoje > 0 ? ` Hoje dá ${formatarReais(dica.hoje)}.` : " Hoje ainda não há folga.")}
          </p>
        ) : (
          <p>
            Neste ciclo nenhum dia tem folga acima da reserva. Vale rever o diário e as contas fixas, ou esperar o próximo
            ciclo.
          </p>
        )}
        <ul className="dica-lista">
          <li>
            <strong>Guarde assim que o dinheiro entra.</strong> É quando a conta está mais alta e você já sabe tudo o que
            vence até a próxima entrada.
          </li>
          <li>
            <strong>Um valor fixo todo mês</strong> funciona melhor do que guardar o que sobra no fim.
          </li>
          <li>
            <strong>A reserva fica na conta</strong> para imprevistos; prefira uma caixinha com resgate no mesmo dia.
          </li>
        </ul>
        <div className="janela-acoes">
          <button type="button" className="secundario" ref={fechar} onClick={aoFechar}>
            Fechar
          </button>
          {m ? (
            <button type="button" onClick={() => aoUsar(m.data)}>
              Usar {m.data === hoje ? "hoje" : formatarData(m.data).slice(0, 5)}
            </button>
          ) : (
            <Link href="/casal/simulacao" className="botao" onClick={aoFechar}>
              Simular
            </Link>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * "Quanto dá para investir": escolhe o dia de guardar (hoje, o dia do salário ou qualquer data) e
 * mostra o menor saldo do ciclo que começa nesse dia, a reserva, a recomendação e o saldo no fim
 * do ciclo. Só recomenda; o aporte de verdade é registrado no investimento.
 */
export function CartaoCiclo({
  dados,
  hoje,
  opcoesMarco,
  marcoId,
  simulado = false,
}: {
  dados: DadosCiclo;
  hoje: string;
  /** Contas fixas de entrada, para escolher qual fecha o ciclo. */
  opcoesMarco: OpcaoMarco[];
  marcoId: string;
  /** Na Simulação: os números já incluem o plano montado. */
  simulado?: boolean;
}) {
  const [quando, setQuando] = useState(hoje);
  const [teste, setTeste] = useState("");
  const [dicaAberta, setDicaAberta] = useState(false);
  const dica = useMemo(() => melhorDiaParaGuardar(dados, hoje), [dados, hoje]);
  const deHoje = useCiclo(dados, hoje, hoje);
  const c = useCiclo(dados, hoje, quando);
  const ehHoje = c.hoje === hoje;
  const diaDoSalario = deHoje.proximaEntrada?.data;

  const ajustes = (
    <details className="editar-recolhido ciclo-ajustes">
      <summary>
        <Icone nome="editar" tamanho={16} /> Ajustar reserva e ciclo
      </summary>
      <Formulario acao={salvarAjustesCicloAcao} rotuloBotao="Salvar" className="formulario formulario-compacto">
        <label>
          Reserva mínima na conta (R$)
          <input name="reserva_minima" inputMode="decimal" defaultValue={campoValor(c.reserva)} placeholder="0,00" />
          <small className="texto-suave">Quanto vocês querem ter na conta, no mínimo, até a próxima entrada.</small>
        </label>
        <label>
          O ciclo vai até
          <select name="marco_ciclo" defaultValue={opcoesMarco.some((o) => o.id === marcoId) ? marcoId : ""}>
            <option value="">A próxima entrada fixa, qualquer uma</option>
            {opcoesMarco.map((o) => (
              <option key={o.id} value={o.id}>
                {o.descricao} (dia {o.dia})
              </option>
            ))}
          </select>
        </label>
      </Formulario>
    </details>
  );

  const escolhaDoDia = (
    <div className="ciclo-quando">
      <label>
        Quando guardar
        <input type="date" value={quando} min={hoje} onChange={(e) => setQuando(e.target.value || hoje)} />
      </label>
      <Fichas rotulo="Atalhos de data">
        <button type="button" className="ficha" aria-pressed={ehHoje} onClick={() => setQuando(hoje)}>
          Hoje
        </button>
        {diaDoSalario && (
          <button
            type="button"
            className="ficha"
            aria-pressed={quando === diaDoSalario}
            onClick={() => setQuando(diaDoSalario)}
          >
            Quando {deHoje.proximaEntrada!.descricao} cair ({formatarData(diaDoSalario).slice(0, 5)})
          </button>
        )}
      </Fichas>
      <button type="button" className="ciclo-dica" onClick={() => setDicaAberta(true)}>
        <Icone nome="dica" tamanho={18} />
        <span>
          {dica
            ? `Dica: o melhor dia para guardar é ${dica.melhor.data === hoje ? "hoje" : formatarData(dica.melhor.data).slice(0, 5)} (até ${formatarReais(dica.melhor.sugestao)})`
            : "Quando é bom começar a guardar?"}
        </span>
        <Icone nome="seta" tamanho={16} />
      </button>
      {dicaAberta && (
        <JanelaDica
          dica={dica}
          hoje={hoje}
          aoFechar={() => setDicaAberta(false)}
          aoUsar={(d) => {
            setQuando(d);
            setDicaAberta(false);
          }}
        />
      )}
    </div>
  );

  if (c.situacao === "sem-entrada") {
    return (
      <section className="cartao ciclo" aria-labelledby="ciclo-titulo">
        <h2 id="ciclo-titulo">Quanto dá para investir</h2>
        <p className="texto-suave">
          Para calcular, preciso saber quando entra o próximo dinheiro
          {ehHoje ? "" : ` depois de ${formatarData(c.hoje)}`}. Cadastre o salário (ou outra entrada) em{" "}
          <Link href="/casal/fixos">Contas fixas</Link>.
        </p>
        {!ehHoje && escolhaDoDia}
        {opcoesMarco.length > 0 && ajustes}
      </section>
    );
  }
  if (c.situacao === "sem-projecao" || !c.menorSaldo || !c.proximaEntrada) {
    return (
      <section className="cartao ciclo" aria-labelledby="ciclo-titulo">
        <h2 id="ciclo-titulo">Quanto dá para investir</h2>
        <p className="texto-suave">
          Ainda não dá para projetar o saldo até {c.proximaEntrada ? formatarData(c.proximaEntrada.data) : "a próxima entrada"}.
          {ehHoje ? (
            <>
              {" "}Confira o saldo de hoje no <Link href="/casal">Dia a dia</Link>.
            </>
          ) : (
            " Escolha uma data mais perto."
          )}
        </p>
        {!ehHoje && escolhaDoDia}
      </section>
    );
  }

  const semFolga = c.sugestao <= 0;
  const dia = ehHoje ? "hoje" : `em ${formatarData(c.hoje)}`;

  return (
    <section className={`cartao ciclo faixa-fundo-${semFolga ? faixaDoSaldo(c.menorSaldo.saldo) : "otimo"}`} aria-labelledby="ciclo-titulo">
      <div>
        <span className="rotulo">{simulado ? "Com o plano simulado" : "Recomendação"}</span>
        <h2 id="ciclo-titulo">Quanto dá para investir</h2>
      </div>

      {escolhaDoDia}

      <p className="ciclo-janela">
        Ciclo de {ehHoje ? "hoje" : formatarData(c.hoje)} até {formatarData(c.fim)}: a entrada seguinte é{" "}
        <strong>{c.proximaEntrada.descricao}</strong> ({formatarReais(c.proximaEntrada.valor)}) em{" "}
        {formatarData(c.proximaEntrada.data)}.
      </p>

      <div className="ciclo-recomendado">
        <span>Pode investir {dia}</span>
        <strong>{formatarReais(c.sugestao)}</strong>
      </div>

      {semFolga && (
        <p className="ciclo-sem-folga" role="status">
          {c.primeiroNegativo
            ? `Sem folga neste ciclo: a conta já fica negativa em ${formatarData(c.primeiroNegativo)}. Melhor não investir ${dia}.`
            : `Sem folga neste ciclo: o saldo mais baixo não passa da reserva de ${formatarReais(c.reserva)}. Melhor não investir ${dia}.`}
        </p>
      )}

      <dl className="ciclo-numeros">
        <div>
          <dt>Menor saldo do ciclo</dt>
          <dd>
            {formatarReais(c.menorSaldo.saldo)} <small>em {formatarData(c.menorSaldo.data)}</small>
          </dd>
        </div>
        <div>
          <dt>Reserva mínima</dt>
          <dd>{formatarReais(c.reserva)}</dd>
        </div>
        <div>
          <dt>No fim do ciclo, investindo</dt>
          <dd>
            {formatarReais(c.saldoFimCicloInvestindo)} <small>sem investir: {formatarReais(c.saldoFimCiclo)}</small>
          </dd>
        </div>
      </dl>

      {ehHoje && c.guardadoNoCiclo > 0 && (
        <p className="ciclo-nota">Vocês já guardaram {formatarReais(c.guardadoNoCiclo)} neste ciclo (já descontado acima).</p>
      )}
      {c.marcoIgnorado && (
        <p className="ciclo-nota">A entrada escolhida para fechar o ciclo não existe mais; usei a próxima entrada fixa.</p>
      )}

      <label className="ciclo-teste">
        E se investir {dia} (R$)
        <input value={teste} onChange={(e) => setTeste(e.target.value)} inputMode="decimal" placeholder={campoValor(c.sugestao) || "0,00"} />
      </label>
      <AvisoAporte ciclo={c} valor={lerNumero(teste)} />

      <p className="ciclo-nota">
        É só uma recomendação{simulado ? "" : ": para guardar de verdade, registre o aporte no investimento abaixo (ele sai da conta)"}.
        O cálculo usa as contas fixas e o diário: se estiverem desatualizados, a sugestão erra junto.
      </p>
      {ajustes}
    </section>
  );
}
