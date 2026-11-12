"use client";

import { useEffect, useRef } from "react";
import { soltarPetalas } from "@/componentes/Celebracao";
import { useFormStatus } from "react-dom";
import { ROTULO_PRESENCA, type Presenca } from "@/modulos/convidados";
import { alternarPresencaAcao } from "./acoes";

function Botao({ presenca }: { presenca: Presenca }) {
  const { pending } = useFormStatus();
  // O "pop" só toca quando a presença muda (não ao abrir a lista).
  const inicial = useRef(presenca);
  const mudou = presenca !== inicial.current;
  const botao = useRef<HTMLButtonElement>(null);
  // Confirmou presença: pétalas saem do botão.
  useEffect(() => {
    if (mudou && presenca === "confirmado" && botao.current) soltarPetalas(botao.current);
  }, [mudou, presenca]);
  return (
    <button
      ref={botao}
      type="submit"
      key={mudou ? presenca : "inicial"}
      className={`presenca presenca-${presenca}${mudou ? " presenca-mudou" : ""}${pending ? " presenca-salvando" : ""}`}
      disabled={pending}
      title="Toque para mudar: pendente → confirmado → não vai"
      aria-label={`Presença: ${ROTULO_PRESENCA[presenca]}. Toque para mudar.`}
    >
      <i aria-hidden="true" />
      {pending ? "…" : ROTULO_PRESENCA[presenca]}
    </button>
  );
}

/** Um toque muda a presença: pendente → confirmado → não vai → pendente. */
export function BotaoPresenca({ id, presenca }: { id: string; presenca: Presenca }) {
  return (
    <form action={alternarPresencaAcao}>
      <input type="hidden" name="id" value={id} />
      <Botao presenca={presenca} />
    </form>
  );
}
