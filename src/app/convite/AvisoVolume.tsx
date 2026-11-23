"use client";

import { useEffect, useRef, useState } from "react";

/** Guarda na aba do navegador que o aviso já foi visto (recarregar não mostra de novo). */
const CHAVE_VISTO = "convite-aviso-volume";

/**
 * Aviso discreto ao entrar no site: "Aumente o volume". Só informa; o OK apenas fecha.
 * Aparece por cima do envelope, uma vez por visita, com o papel e a moldura do convite.
 */
export function AvisoVolume() {
  const [estado, setEstado] = useState<"escondido" | "aberto" | "saindo">("escondido");
  const ok = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let visto = false;
    try {
      visto = sessionStorage.getItem(CHAVE_VISTO) === "sim";
    } catch {
      // sem armazenamento: mostra
    }
    if (visto) return;
    const t = window.setTimeout(() => setEstado("aberto"), 600);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (estado !== "aberto") return;
    ok.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  function fechar() {
    try {
      sessionStorage.setItem(CHAVE_VISTO, "sim");
    } catch {
      // segue sem lembrar
    }
    setEstado("saindo");
    window.setTimeout(() => setEstado("escondido"), 450);
  }

  if (estado === "escondido") return null;

  return (
    <div className="cv-aviso-fundo" data-estado={estado}>
      <div className="cv-aviso" role="alertdialog" aria-modal="true" aria-labelledby="aviso-titulo" aria-describedby="aviso-texto">
        <svg className="cv-aviso-icone" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" />
          <path d="M15.5 9a4 4 0 0 1 0 6" />
          <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
        </svg>
        <p className="cv-aviso-titulo" id="aviso-titulo">
          Aumente o volume
        </p>
        <p className="cv-aviso-texto" id="aviso-texto">
          para ter toda a experiência do nosso convite.
        </p>
        <button type="button" className="cv-botao cv-aviso-ok" ref={ok} onClick={fechar}>
          OK
        </button>
      </div>
    </div>
  );
}
