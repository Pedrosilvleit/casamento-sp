"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icone } from "./Icone";
import { SeletorTema } from "./SeletorTema";

/** Engrenagem do cabeçalho (celular): abre a escolha de aparência e o atalho para a Administração. */
export function MenuEngrenagem() {
  const [aberto, setAberto] = useState(false);
  const caminho = usePathname();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => setAberto(false), [caminho]);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  return (
    <div className="engrenagem" ref={ref}>
      <button
        type="button"
        className="botao-icone"
        aria-label="Configurações"
        title="Configurações"
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
      >
        <Icone nome="ajustes" />
      </button>
      {aberto && (
        <div className="engrenagem-menu" role="dialog" aria-label="Configurações">
          <p className="rotulo-caixa">Aparência</p>
          <SeletorTema />
          <Link href="/admin" className="engrenagem-link">
            <Icone nome="ajustes" tamanho={18} />
            Administração
          </Link>
        </div>
      )}
    </div>
  );
}
