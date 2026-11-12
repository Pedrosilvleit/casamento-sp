"use client";

import { useLayoutEffect, useRef } from "react";

const ATIVO = '[aria-pressed="true"], [aria-current="page"]';

/**
 * Pílula dourada que desliza com mola até a opção ativa de um grupo (fichas ou abas),
 * como no seletor Dias | Meses da contagem. Mede a opção ativa (botão com
 * `aria-pressed="true"` ou link com `aria-current="page"`) e acompanha as mudanças sozinha.
 *
 * Uso: `const ref = usePilulaDeslizante<HTMLDivElement>()`, no grupo `ref={ref}` e,
 * como primeiro filho, `<span className="pilula-deslizante" aria-hidden="true" />`.
 * Até medir (antes da hidratação), o grupo mantém o visual antigo da opção ativa.
 */
export function usePilulaDeslizante<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useLayoutEffect(() => {
    const grupo = ref.current;
    const pilula = grupo?.querySelector<HTMLElement>(":scope > .pilula-deslizante");
    if (!grupo || !pilula) return;
    let visivel = false;

    const posicionar = () => {
      const ativo = grupo.querySelector<HTMLElement>(`:scope > ${ATIVO.split(", ").join(", :scope > ")}`);
      if (!ativo) {
        pilula.style.opacity = "0";
        visivel = false;
        return;
      }
      // Ao aparecer do nada (primeira vez ou depois de nenhuma ativa), vai direto, sem deslizar.
      if (!visivel) pilula.style.transition = "none";
      pilula.style.width = `${ativo.offsetWidth}px`;
      pilula.style.height = `${ativo.offsetHeight}px`;
      pilula.style.transform = `translate(${ativo.offsetLeft}px, ${ativo.offsetTop}px)`;
      pilula.style.opacity = "1";
      if (!visivel) {
        void pilula.offsetWidth; // aplica a posição antes de devolver a transição
        pilula.style.transition = "";
        visivel = true;
      }
      grupo.dataset.pilula = "pronta";
    };

    posicionar();
    const mudancas = new MutationObserver(posicionar);
    mudancas.observe(grupo, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-pressed", "aria-current"] });
    const tamanho = new ResizeObserver(posicionar);
    tamanho.observe(grupo);
    return () => {
      mudancas.disconnect();
      tamanho.disconnect();
    };
  }, []);

  return ref;
}

/** Grupo de fichas (botões com `aria-pressed`) com a pílula deslizante. */
export function Fichas({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  const ref = usePilulaDeslizante<HTMLDivElement>();
  return (
    <div ref={ref} className="fichas" role="group" aria-label={rotulo}>
      <span className="pilula-deslizante" aria-hidden="true" />
      {children}
    </div>
  );
}
