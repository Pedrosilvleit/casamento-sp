"use client";

import { useState } from "react";
import { Icone } from "@/componentes/Icone";
import { linkDoConvite, mensagemDoConvite } from "@/modulos/convite";

/**
 * Link pessoal do convite da família: "Copiar link" e "Enviar no WhatsApp" (com a mensagem pronta).
 * O link usa o endereço aberto agora: na produção, o da produção; no Preview, o do Preview.
 */
export function LinkConvite({ convidadoId, familia }: { convidadoId: string; familia: string }) {
  const [copiado, setCopiado] = useState(false);
  const link = () => linkDoConvite(window.location.origin, convidadoId);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link());
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2200);
    } catch {
      // sem acesso à área de transferência: mostra o link para copiar à mão
      window.prompt("Copie o link do convite:", link());
    }
  }

  function whatsapp() {
    const texto = mensagemDoConvite(familia, link());
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
  }

  return (
    <>
      <button type="button" className="acao-link" onClick={copiar} aria-live="polite">
        <Icone nome={copiado ? "check" : "link"} tamanho={16} /> {copiado ? "Link copiado!" : "Copiar link do convite"}
      </button>
      <button type="button" className="acao-link" onClick={whatsapp}>
        <Icone nome="mensagem" tamanho={16} /> Enviar no WhatsApp
      </button>
    </>
  );
}
