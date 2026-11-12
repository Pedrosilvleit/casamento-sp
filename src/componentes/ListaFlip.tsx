"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Lista que anima a troca de lugar dos itens (técnica FLIP): quando a ordem muda, cada item
 * sai da posição antiga e desliza até a nova (0,52 s); o que sobe cresce um pouco, com sombra.
 * Os itens precisam de `data-flip` com um id estável.
 */
export function ListaFlip({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLOListElement>(null);
  const antes = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const lista = ref.current;
    if (!lista) return;
    const itens = [...lista.querySelectorAll<HTMLElement>(":scope > [data-flip]")];
    const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const agora = new Map<string, number>();
    for (const el of itens) {
      const id = el.dataset.flip!;
      const topo = el.getBoundingClientRect().top + scrollY;
      agora.set(id, topo);
      const velho = antes.current.get(id);
      if (velho === undefined || reduzir) continue;
      const dy = velho - topo;
      if (Math.abs(dy) < 1) continue;
      const sobe = dy > 0;
      el.animate(
        [
          { transform: `translateY(${dy}px)`, zIndex: sobe ? 2 : 1 },
          sobe
            ? { transform: `translateY(${dy / 2}px) scale(1.03)`, boxShadow: "0 18px 36px rgb(0 0 0 / 0.22)", zIndex: 2, offset: 0.5 }
            : { transform: `translateY(${dy / 2}px)`, offset: 0.5 },
          { transform: "none", zIndex: sobe ? 2 : 1 },
        ],
        { duration: 520, easing: "ease-in-out" },
      );
    }
    antes.current = agora;
  });

  return (
    <ol ref={ref} className={className}>
      {children}
    </ol>
  );
}
