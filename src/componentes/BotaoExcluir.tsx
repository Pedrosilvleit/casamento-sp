"use client";

import { useFormStatus } from "react-dom";

function Botao({ rotulo }: { rotulo: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="perigo" disabled={pending}>
      {pending ? "Excluindo…" : rotulo}
    </button>
  );
}

/** Botão de excluir que pede confirmação antes de enviar. */
export function BotaoExcluir({
  acao,
  id,
  pergunta,
  rotulo = "Excluir",
}: {
  acao: (dados: FormData) => Promise<void>;
  id: string;
  pergunta: string;
  rotulo?: string;
}) {
  return (
    <form
      action={acao}
      onSubmit={(evento) => {
        if (!window.confirm(pergunta)) evento.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <Botao rotulo={rotulo} />
    </form>
  );
}
