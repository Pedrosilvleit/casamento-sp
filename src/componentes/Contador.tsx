"use client";

import { useEffect, useRef, useState } from "react";

/** Acha o número dentro de um texto em pt-BR ("R$ 26.091,44", "200", "−3"). */
function lerNumero(texto: string) {
  const m = texto.match(/-?\d[\d.]*(,\d+)?/);
  if (!m) return null;
  const casas = m[1] ? m[1].length - 1 : 0;
  const valor = Number(m[0].replace(/\./g, "").replace(",", "."));
  return Number.isFinite(valor) ? { valor, casas, inicio: m.index!, fim: m.index! + m[0].length } : null;
}

/**
 * Número que conta de 0 até o valor ao aparecer na tela (0,9 s, desacelerando) e termina
 * exatamente no texto original. Uma vez só; com "reduzir movimento", mostra direto.
 */
export function Contador({ texto, duracao = 900 }: { texto: string; duracao?: number }) {
  const [mostrado, setMostrado] = useState(texto);
  const feito = useRef(false);

  useEffect(() => {
    const n = lerNumero(texto);
    if (feito.current || !n || n.valor === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMostrado(texto);
      return;
    }
    feito.current = true;
    const formatar = (v: number) =>
      texto.slice(0, n.inicio) +
      v.toLocaleString("pt-BR", { minimumFractionDigits: n.casas, maximumFractionDigits: n.casas }) +
      texto.slice(n.fim);
    let quadro = 0;
    const t0 = performance.now();
    const passo = (t: number) => {
      const p = Math.min(1, (t - t0) / duracao);
      const e = 1 - Math.pow(1 - p, 3);
      if (p < 1) {
        setMostrado(formatar(n.valor * e));
        quadro = requestAnimationFrame(passo);
      } else setMostrado(texto);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [texto, duracao]);

  return (
    <>
      <span aria-hidden="true">{mostrado}</span>
      <span className="sr-only">{texto}</span>
    </>
  );
}
