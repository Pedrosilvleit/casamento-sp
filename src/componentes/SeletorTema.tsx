"use client";

import { useEffect, useState } from "react";
import { COOKIE_TEMA, COR_TEMA, lerTema, ROTULO_TEMA, type Tema } from "@/modulos/tema";
import { usePilulaDeslizante } from "./PilulaDeslizante";

const OPCOES: Tema[] = ["dia", "noite", "auto"];

function temaAtual(): Tema {
  return lerTema(document.documentElement.dataset.tema);
}

/** Troca as metas theme-color para o tema escolhido (no Auto, uma por esquema do aparelho). */
function atualizarCorDaBarra(tema: Tema) {
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
  const metas: [string, string | null][] =
    tema === "auto"
      ? [
          [COR_TEMA.dia, "(prefers-color-scheme: light)"],
          [COR_TEMA.noite, "(prefers-color-scheme: dark)"],
        ]
      : [[COR_TEMA[tema], null]];
  for (const [cor, media] of metas) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = cor;
    if (media) meta.media = media;
    document.head.appendChild(meta);
  }
}

function aplicar(tema: Tema) {
  if (tema === "auto") delete document.documentElement.dataset.tema;
  else document.documentElement.dataset.tema = tema;
  atualizarCorDaBarra(tema);
  try {
    document.cookie = `${COOKIE_TEMA}=${tema}; path=/; max-age=${60 * 60 * 24 * 400}; samesite=lax`;
  } catch {
    // sem cookie: vale até recarregar
  }
}

/** O tema que aparece de fato na tela (resolve o Auto pelo aparelho). */
function escuroNaTela(tema: Tema) {
  return tema === "noite" || (tema === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
}

/**
 * Seletor Claro | Escuro | Auto, com o marcador em degradê que desliza.
 * Ao trocar, a nova aparência se abre num círculo a partir do botão tocado (quando o navegador permite).
 */
export function SeletorTema() {
  const [tema, setTema] = useState<Tema>("auto");
  const ref = usePilulaDeslizante<HTMLDivElement>();

  useEffect(() => setTema(temaAtual()), []);

  const escolher = (novo: Tema, botao: HTMLElement) => {
    if (novo === tema) return;
    const mudaNaTela = escuroNaTela(novo) !== escuroNaTela(tema);
    setTema(novo);
    const doc = document as Document & { startViewTransition?: (f: () => void) => { ready: Promise<void> } };
    const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!mudaNaTela || reduzir || !doc.startViewTransition) {
      aplicar(novo);
      return;
    }
    const r = botao.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transicao = doc.startViewTransition(() => aplicar(novo));
    transicao.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
          { duration: 800, easing: "cubic-bezier(.6,0,.3,1)", pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => {});
  };

  return (
    <div ref={ref} className="fichas seletor-tema" role="group" aria-label="Aparência">
      <span className="pilula-deslizante" aria-hidden="true" />
      {OPCOES.map((t) => (
        <button key={t} type="button" className="ficha" aria-pressed={tema === t} onClick={(e) => escolher(t, e.currentTarget)}>
          {ROTULO_TEMA[t]}
        </button>
      ))}
    </div>
  );
}
