"use client";

import { useEffect, useState, useTransition } from "react";
import { alternarBlocoAcao } from "./acoes-inicio";

/**
 * Liga/desliga um widget do Início. Muda na hora (a bolinha desliza com mola, como a
 * pílula do seletor Dias | Meses) e grava na planilha por trás, sem esperar a resposta.
 */
export function Interruptor({ bloco, visivel, rotulo }: { bloco: string; visivel: boolean; rotulo: string }) {
  const [ligado, setLigado] = useState(visivel);
  const [, iniciar] = useTransition();

  // Quando a página volta do servidor, vale o que está gravado.
  useEffect(() => setLigado(visivel), [visivel]);

  const alternar = () => {
    const novo = !ligado;
    setLigado(novo);
    iniciar(async () => {
      const dados = new FormData();
      dados.set("bloco", bloco);
      dados.set("visivel", novo ? "sim" : "nao");
      await alternarBlocoAcao(dados);
    });
  };

  return (
    <button type="button" className="interruptor" role="switch" aria-checked={ligado} aria-label={`Mostrar ${rotulo}`} onClick={alternar}>
      <i />
    </button>
  );
}
