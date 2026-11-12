"use client";

import { useEffect, useState } from "react";
import { Icone } from "@/componentes/Icone";
import { contagemRegressiva, DATA_CASAMENTO, HORA_CASAMENTO } from "@/modulos/inicio";
import { COOKIE_TAMANHO_CONTAGEM, type TamanhoContagem } from "@/modulos/preferencias";
import { alternarBlocoAcao } from "./acoes-inicio";

const dois = (n: number) => String(n).padStart(2, "0");

/**
 * Contagem regressiva para o casamento: meses, dias, horas, minutos e segundos, andando sozinha.
 * Fica sempre em primeiro no Início. "Grande" ou "compacta": cada aparelho guarda a sua escolha.
 */
export function ContagemCasamento({ agoraServidor, tamanhoInicial }: { agoraServidor: number; tamanhoInicial: TamanhoContagem }) {
  // Começa com a hora do servidor (igual nos dois lados, sem diferença na hidratação) e passa a andar no aparelho.
  const [agora, setAgora] = useState(agoraServidor);
  const [tamanho, setTamanho] = useState(tamanhoInicial);

  useEffect(() => {
    setAgora(Date.now());
    // Acorda no começo de cada segundo, para os segundos virarem juntos com o relógio do aparelho.
    let timer = 0;
    const tique = () => {
      setAgora(Date.now());
      timer = window.setTimeout(tique, 1000 - (Date.now() % 1000));
    };
    timer = window.setTimeout(tique, 1000 - (Date.now() % 1000));
    return () => window.clearTimeout(timer);
  }, []);

  const c = contagemRegressiva(agora);
  const [ano, mes, dia] = DATA_CASAMENTO.split("-");
  const hora = HORA_CASAMENTO.replace(":00", "h");

  const trocarTamanho = () => {
    const novo: TamanhoContagem = tamanho === "grande" ? "compacta" : "grande";
    setTamanho(novo);
    try {
      document.cookie = `${COOKIE_TAMANHO_CONTAGEM}=${novo}; path=/; max-age=${60 * 60 * 24 * 400}; samesite=lax`;
    } catch {
      // sem cookie: vale até recarregar
    }
  };

  const unidades = [
    { valor: c.meses, rotulo: c.meses === 1 ? "mês" : "meses", curto: "m" },
    { valor: c.dias, rotulo: c.dias === 1 ? "dia" : "dias", curto: "d" },
    { valor: c.horas, rotulo: c.horas === 1 ? "hora" : "horas", curto: "h" },
    { valor: c.minutos, rotulo: c.minutos === 1 ? "minuto" : "minutos", curto: "min" },
    { valor: c.segundos, rotulo: c.segundos === 1 ? "segundo" : "segundos", curto: "s" },
  ];

  const acoes = (
    <div className="contagem-acoes">
      <button
        type="button"
        className="botao-icone widget-fechar"
        onClick={trocarTamanho}
        aria-label={tamanho === "grande" ? "Deixar a contagem compacta" : "Deixar a contagem grande"}
        title={tamanho === "grande" ? "Compactar" : "Aumentar"}
      >
        <Icone nome={tamanho === "grande" ? "recolher" : "expandir"} tamanho={16} />
      </button>
      <form action={alternarBlocoAcao}>
        <input type="hidden" name="bloco" value="contagem" />
        <input type="hidden" name="visivel" value="nao" />
        <button type="submit" className="botao-icone widget-fechar" aria-label="Esconder a contagem" title="Esconder do início">
          <Icone nome="fechar" tamanho={16} />
        </button>
      </form>
    </div>
  );

  if (tamanho === "compacta") {
    return (
      <section className="contagem-casamento contagem-compacta widget widget-inteiro" aria-label="Contagem para o casamento">
        <p className="contagem-linha">
          {c.chegou ? (
            <strong>É hoje! 💍</strong>
          ) : (
            <>
              <span className="contagem-faltam">Faltam</span>
              <span className="contagem-numeros" aria-hidden="true">
                {unidades.map((u, i) => (
                  <span key={u.curto}>
                    <strong>{i < 2 ? u.valor : dois(u.valor)}</strong>
                    <small>{u.curto}</small>
                  </span>
                ))}
              </span>
              <span className="sr-only">
                {unidades.map((u) => `${u.valor} ${u.rotulo}`).join(", ")}
              </span>
            </>
          )}
          <span className="contagem-data-curta">
            {dia}·{mes}·{ano} · {hora}
          </span>
        </p>
        {acoes}
      </section>
    );
  }

  return (
    <section className="contagem-casamento widget widget-inteiro" aria-label="Contagem para o casamento">
      {acoes}
      <p className="sobretitulo">Sophia &amp; Pedro</p>
      {c.chegou ? (
        <p className="contagem-numero contagem-hoje">É hoje! 💍</p>
      ) : (
        <>
          <div className="contagem-relogio" role="timer" aria-label={`Faltam ${unidades.map((u) => `${u.valor} ${u.rotulo}`).join(", ")}`}>
            {unidades.map((u, i) => (
              <div key={u.curto} className="contagem-unidade">
                <span className="contagem-valor" aria-hidden="true">
                  {i < 2 ? u.valor : dois(u.valor)}
                </span>
                <span className="contagem-rotulo" aria-hidden="true">
                  {u.rotulo}
                </span>
              </div>
            ))}
          </div>
          <p className="contagem-texto">para o grande dia</p>
        </>
      )}
      <p className="contagem-data">
        {dia} · {mes} · {ano} · {hora}
      </p>
    </section>
  );
}
