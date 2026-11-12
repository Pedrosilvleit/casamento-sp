"use client";

import Link from "next/link";
import { useState } from "react";
import { Formulario } from "@/componentes/Formulario";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais, lerValor } from "@/lib/formato";
import { faixaDoSaldo } from "@/modulos/casal-calculo";
import { avaliarAporte, type ResultadoCiclo } from "@/modulos/casal-ciclo";
import { salvarAjustesCicloAcao } from "./acoes";

export interface OpcaoMarco {
  id: string;
  descricao: string;
  dia: number;
}

const campoValor = (v: number) => (v ? v.toFixed(2).replace(".", ",") : "");

function lerNumero(texto: string): number {
  try {
    return texto.trim() ? lerValor(texto) : 0;
  } catch {
    return 0;
  }
}

/**
 * Alerta de um aporte: some quando está tudo bem; amarelo se fura a reserva; vermelho se a conta
 * fica negativa antes da próxima entrada. Usado no cartão do ciclo e no formulário de aporte.
 */
export function AvisoAporte({ ciclo, valor, data }: { ciclo: ResultadoCiclo; valor: number; data?: string }) {
  if (valor <= 0 || ciclo.situacao !== "ok") return null;
  const a = avaliarAporte(ciclo, valor, data && data > ciclo.hoje ? data : ciclo.hoje);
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

/**
 * "Quanto dá para investir neste ciclo": menor saldo até a próxima entrada, reserva, recomendação
 * e saldo no fim do ciclo. Só recomenda; o aporte de verdade é registrado no investimento.
 */
export function CartaoCiclo({
  ciclo,
  opcoesMarco,
  marcoId,
  simulado = false,
}: {
  ciclo: ResultadoCiclo;
  /** Contas fixas de entrada, para escolher qual fecha o ciclo. */
  opcoesMarco: OpcaoMarco[];
  marcoId: string;
  /** Na Simulação: os números já incluem o plano montado. */
  simulado?: boolean;
}) {
  const [teste, setTeste] = useState("");
  const c = ciclo;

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

  if (c.situacao === "sem-entrada") {
    return (
      <section className="cartao ciclo" aria-labelledby="ciclo-titulo">
        <h2 id="ciclo-titulo">Quanto dá para investir neste ciclo</h2>
        <p className="texto-suave">
          Para calcular, preciso saber quando entra o próximo dinheiro. Cadastre o salário (ou outra entrada) em{" "}
          <Link href="/casal/fixos">Contas fixas</Link>.
        </p>
        {opcoesMarco.length > 0 && ajustes}
      </section>
    );
  }
  if (c.situacao === "sem-projecao" || !c.menorSaldo || !c.proximaEntrada) {
    return (
      <section className="cartao ciclo" aria-labelledby="ciclo-titulo">
        <h2 id="ciclo-titulo">Quanto dá para investir neste ciclo</h2>
        <p className="texto-suave">
          Ainda não dá para projetar o saldo até {c.proximaEntrada ? formatarData(c.proximaEntrada.data) : "a próxima entrada"}.
          Confira o saldo de hoje no <Link href="/casal">Dia a dia</Link>.
        </p>
      </section>
    );
  }

  const valorTeste = lerNumero(teste);
  const semFolga = c.sugestao <= 0;

  return (
    <section className={`cartao ciclo faixa-fundo-${semFolga ? faixaDoSaldo(c.menorSaldo.saldo) : "otimo"}`} aria-labelledby="ciclo-titulo">
      <div>
        <span className="rotulo">{simulado ? "Com o plano simulado" : "Recomendação"}</span>
        <h2 id="ciclo-titulo">Quanto dá para investir neste ciclo</h2>
        <p className="ciclo-janela">
          De hoje até {formatarData(c.fim)}: a próxima entrada é <strong>{c.proximaEntrada.descricao}</strong> (
          {formatarReais(c.proximaEntrada.valor)}) em {formatarData(c.proximaEntrada.data)}.
        </p>
      </div>

      <div className="ciclo-recomendado">
        <span>Pode investir</span>
        <strong>{formatarReais(c.sugestao)}</strong>
      </div>

      {semFolga && (
        <p className="ciclo-sem-folga" role="status">
          {c.primeiroNegativo
            ? `Sem folga neste ciclo: a conta já fica negativa em ${formatarData(c.primeiroNegativo)}. Melhor não investir agora.`
            : `Sem folga neste ciclo: o saldo mais baixo não passa da reserva de ${formatarReais(c.reserva)}. Melhor não investir agora.`}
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

      {c.guardadoNoCiclo > 0 && (
        <p className="ciclo-nota">Vocês já guardaram {formatarReais(c.guardadoNoCiclo)} neste ciclo (já descontado acima).</p>
      )}
      {c.marcoIgnorado && (
        <p className="ciclo-nota">A entrada escolhida para fechar o ciclo não existe mais; usei a próxima entrada fixa.</p>
      )}

      <label className="ciclo-teste">
        E se investir hoje (R$)
        <input value={teste} onChange={(e) => setTeste(e.target.value)} inputMode="decimal" placeholder={campoValor(c.sugestao) || "0,00"} />
      </label>
      <AvisoAporte ciclo={c} valor={valorTeste} />

      <p className="ciclo-nota">
        É só uma recomendação{simulado ? "" : ": para guardar de verdade, registre o aporte no investimento abaixo (ele sai da conta)"}.
        O cálculo usa as contas fixas e o diário: se estiverem desatualizados, a sugestão erra junto.
      </p>
      {ajustes}
    </section>
  );
}
