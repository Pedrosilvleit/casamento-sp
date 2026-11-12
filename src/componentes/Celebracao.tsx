"use client";

import { useEffect, useState } from "react";
import { COOKIE_AVISO } from "@/lib/aviso-rapido";
import { Icone } from "./Icone";

const CORES_PETALAS = ["#D2007F", "#ED0D92", "#F27F8E", "#FF7A00", "#FFB703"];

/** Dez pétalas rosa, laranja e amarelas que saem do elemento e caem (0,9 s). Nada com "reduzir movimento". */
export function soltarPetalas(origem: Element) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = origem.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  for (let i = 0; i < 10; i++) {
    const p = document.createElement("i");
    p.className = "petala";
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.background = CORES_PETALAS[i % CORES_PETALAS.length];
    document.body.appendChild(p);
    const a = ((Math.PI * 2 * i) / 10) + Math.random() * 0.4;
    const d = 34 + Math.random() * 30;
    p.animate(
      [
        { transform: "translate(0,0) scale(.4) rotate(0)", opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 10}px) scale(1) rotate(${a * 90}deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${Math.cos(a) * d * 1.3}px,${Math.sin(a) * d + 34}px) scale(.6) rotate(${a * 180}deg)`, opacity: 0 },
      ],
      { duration: 900, easing: "ease-out", fill: "forwards" },
    ).finished.then(() => p.remove(), () => p.remove());
  }
}


/** Aviso que desce do topo e some sozinho em 2,4 s. Lê (e apaga) o recado deixado pela ação do servidor. */
export function AvisoRapido() {
  const [texto, setTexto] = useState<string | null>(null);
  useEffect(() => {
    const m = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_AVISO}=([^;]*)`));
    if (!m) return;
    document.cookie = `${COOKIE_AVISO}=; path=/; max-age=0`;
    setTexto(decodeURIComponent(m[1]));
    const fim = window.setTimeout(() => setTexto(null), 2400);
    return () => window.clearTimeout(fim);
  }, []);
  if (!texto) return null;
  return (
    <div className="aviso-rapido" role="status">
      <span>
        <Icone nome="check" tamanho={16} />
      </span>
      {texto}
    </div>
  );
}
