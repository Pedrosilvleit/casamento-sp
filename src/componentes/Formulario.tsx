"use client";

import { useActionState } from "react";
import type { EstadoAcao } from "@/lib/acao";

/**
 * Formulário ligado a uma ação do servidor. Mostra a mensagem de erro devolvida
 * pela ação e desabilita o botão enquanto salva.
 */
export function Formulario({
  acao,
  rotuloBotao = "Salvar",
  children,
  className = "formulario",
}: {
  acao: (estado: EstadoAcao | null, dados: FormData) => Promise<EstadoAcao | null>;
  rotuloBotao?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [estado, executar, salvando] = useActionState(acao, null);
  return (
    <form action={executar} className={className}>
      {children}
      {estado?.erro && (
        <p className="erro" role="alert">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={salvando}>
        {salvando ? "Salvando…" : rotuloBotao}
      </button>
    </form>
  );
}
