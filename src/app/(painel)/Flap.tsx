"use client";

import { Fragment, useEffect, useState } from "react";

/** Duração de cada metade do giro (ms): a de cima cai, depois a de baixo assenta. */
const METADE_MS = 260;

/**
 * Número com o efeito de placa que vira (split-flap), como nos relógios de estação:
 * quando o valor muda, a metade de cima do número antigo cai dobrando para a frente e
 * a metade de baixo do novo desce até encaixar. Cores e fonte vêm de quem usa.
 */
export function Flap({ valor }: { valor: string }) {
  const [atual, setAtual] = useState(valor);
  const [anterior, setAnterior] = useState<string | null>(null);
  const [giro, setGiro] = useState(0);

  useEffect(() => {
    if (valor === atual) return;
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setAnterior(reduzir ? null : atual);
    setAtual(valor);
    setGiro((g) => g + 1);
    if (reduzir) return;
    const fim = window.setTimeout(() => setAnterior(null), METADE_MS * 2);
    return () => window.clearTimeout(fim);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor]);

  // A medida usa o mais largo dos dois, para "10 → 9" não cortar o número que está caindo.
  const medida = anterior && anterior.length > atual.length ? anterior : atual;

  const girando = anterior !== null;

  return (
    <span className="flap">
      <span className="sr-only">{atual}</span>
      <span className="flap-medida" aria-hidden="true">
        {medida}
      </span>
      <span className="flap-metade flap-cima" aria-hidden="true">
        <span>{atual}</span>
      </span>
      <span className="flap-metade flap-baixo" aria-hidden="true">
        <span>{anterior ?? atual}</span>
      </span>
      {/* As placas que giram são opacas, na cor da caixa: tapam o número de trás como no relógio. */}
      {girando && (
        <Fragment key={giro}>
          <span className="flap-metade flap-cima flap-caindo" aria-hidden="true">
            <span>{anterior}</span>
          </span>
          <span className="flap-metade flap-baixo flap-assentando" aria-hidden="true">
            <span>{atual}</span>
          </span>
        </Fragment>
      )}
    </span>
  );
}
