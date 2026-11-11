"use client";

import { useFormStatus } from "react-dom";
import { ROTULO_PRESENCA, type Presenca } from "@/modulos/convidados";
import { alternarPresencaAcao } from "./acoes";

function Botao({ presenca }: { presenca: Presenca }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={`presenca presenca-${presenca}`}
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
