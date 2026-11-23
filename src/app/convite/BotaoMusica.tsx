"use client";

import { useEffect } from "react";
import { alternarMusica, prepararMusica, useMusica } from "./musica";

/** Botão redondo, no canto de baixo: uma nota musical; riscada quando a música está parada. */
export function BotaoMusica() {
  const { tocando } = useMusica();
  useEffect(() => prepararMusica(), []);
  return (
    <button
      type="button"
      className="cv-musica"
      data-tocando={tocando}
      onClick={alternarMusica}
      aria-label={tocando ? "Pausar a música" : "Tocar a música"}
      aria-pressed={tocando}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 18V5l11-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="17" cy="16" r="3" />
        {!tocando && <path className="cv-musica-risco" d="M3 3l18 18" />}
      </svg>
    </button>
  );
}
