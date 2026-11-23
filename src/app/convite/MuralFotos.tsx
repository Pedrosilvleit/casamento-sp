"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { montarMural } from "@/modulos/convite-mural";

export interface FotoMural {
  nome: string;
  largura: number;
  altura: number;
}

const mini = (f: FotoMural) => `/convite/fotos/${f.nome}-mini.webp`;
const grande = (f: FotoMural) => `/convite/fotos/${f.nome}.webp`;

/** Inclinação de cada polaroide (repete): parece um mural montado à mão, sem ser bagunçado. */
const GIROS = [-3, 2.4, -1.6, 3.2, -2.4, 1.4, -3.4, 2, -1.2, 2.8, -2, 1.8];

/** Não deixa salvar a foto pelo menu (toque longo / botão direito). */
const semMenu = (e: React.SyntheticEvent) => e.preventDefault();

/**
 * Mural de fotos do pré-wedding: polaroides com fita dourada que "pousam" no mural ao aparecer
 * na tela. Tocar numa foto abre a foto grande (setas, deslizar, teclado). Sem opção de baixar:
 * sem menu da imagem, sem arrastar, e a imagem não recebe o toque (o toque longo do iPhone não salva).
 */
export function MuralFotos({ fotos: originais }: { fotos: FotoMural[] }) {
  const [aberta, setAberta] = useState<number | null>(null);
  // Grade sem buracos (posições para 2 e 4 colunas); sem encaixe possível, colunas soltas.
  const pecas = montarMural(originais);
  const fotos = pecas ? pecas.map((p) => p.foto) : originais;
  const mural = useRef<HTMLDivElement>(null);

  // Cada polaroide pousa quando entra na tela (uma vez).
  useEffect(() => {
    const itens = mural.current?.querySelectorAll<HTMLElement>(".cv-polaroid");
    if (!itens?.length) return;
    if (!("IntersectionObserver" in window)) {
      itens.forEach((el) => el.classList.add("pousou"));
      return;
    }
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) {
            e.target.classList.add("pousou");
            obs.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    itens.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  return (
    <>
      <div className="cv-mural-quadro" onContextMenu={semMenu}>
        <div className={pecas ? "cv-mural-grade" : "cv-mural-colunas"} ref={mural}>
          {fotos.map((f, i) => {
            const p = pecas?.[i];
            const estilo = {
              "--giro": `${GIROS[i % GIROS.length] * (p ? 0.5 : 1)}deg`,
              "--atraso": `${(i % 3) * 90}ms`,
              ...(p && {
                "--c2": p.em2.coluna,
                "--l2": p.em2.largura,
                "--r2": p.em2.linha,
                "--a2": p.em2.altura,
                "--c4": p.em4.coluna,
                "--l4": p.em4.largura,
                "--r4": p.em4.linha,
                "--a4": p.em4.altura,
              }),
            } as CSSProperties;
            return (
              <button
                key={f.nome}
                type="button"
                className="cv-polaroid"
                data-forma={p?.forma}
                style={estilo}
                onClick={() => setAberta(i)}
                aria-label={`Ver a foto ${i + 1} de ${fotos.length}`}
              >
                <span className="cv-polaroid-fita" aria-hidden="true" />
                <img
                  src={mini(f)}
                  width={f.largura}
                  height={f.altura}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  onContextMenu={semMenu}
                />
              </button>
            );
          })}
        </div>
      </div>
      {aberta !== null && <FotoAberta fotos={fotos} inicio={aberta} aoFechar={() => setAberta(null)} />}
    </>
  );
}

function FotoAberta({ fotos, inicio, aoFechar }: { fotos: FotoMural[]; inicio: number; aoFechar: () => void }) {
  const [atual, setAtual] = useState(inicio);
  const [direcao, setDirecao] = useState<"proxima" | "anterior" | "abrindo">("abrindo");
  const [saindo, setSaindo] = useState(false);
  const toque = useRef<{ x: number; y: number } | null>(null);
  const total = fotos.length;

  const ir = useCallback(
    (passo: 1 | -1) => {
      setDirecao(passo === 1 ? "proxima" : "anterior");
      setAtual((a) => (a + passo + total) % total);
    },
    [total],
  );

  const fechar = useCallback(() => {
    setSaindo(true);
    window.setTimeout(aoFechar, 280);
  }, [aoFechar]);

  // Teclado, página parada atrás e as vizinhas já carregando.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar();
      if (e.key === "ArrowRight") ir(1);
      if (e.key === "ArrowLeft") ir(-1);
    };
    window.addEventListener("keydown", tecla);
    const raiz = document.documentElement;
    const antes = raiz.style.overflow;
    raiz.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tecla);
      raiz.style.overflow = antes;
    };
  }, [fechar, ir]);

  useEffect(() => {
    for (const passo of [1, -1]) {
      const img = new Image();
      img.src = grande(fotos[(atual + passo + total) % total]);
    }
  }, [atual, fotos, total]);

  const f = fotos[atual];

  return createPortal(
    <div
      className="cv-foto-aberta convite-raiz"
      data-saindo={saindo}
      role="dialog"
      aria-modal="true"
      aria-label={`Foto ${atual + 1} de ${total}`}
      onContextMenu={semMenu}
      onClick={(e) => e.target === e.currentTarget && fechar()}
      onPointerDown={(e) => (toque.current = { x: e.clientX, y: e.clientY })}
      onPointerUp={(e) => {
        const inicio = toque.current;
        toque.current = null;
        if (!inicio) return;
        const dx = e.clientX - inicio.x;
        const dy = e.clientY - inicio.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) ir(dx < 0 ? 1 : -1);
        else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) fechar(); // puxar para baixo fecha
      }}
    >
      <figure key={f.nome} className="cv-foto-moldura" data-direcao={direcao} onClick={(e) => e.stopPropagation()}>
        <img
          src={grande(f)}
          width={f.largura}
          height={f.altura}
          alt={`Foto ${atual + 1} do pré-wedding de Pedro e Sophia`}
          draggable={false}
          onContextMenu={semMenu}
          style={{ aspectRatio: `${f.largura} / ${f.altura}` }}
        />
      </figure>

      <p className="cv-foto-contador" aria-hidden="true">
        {String(atual + 1).padStart(2, "0")} <span>/</span> {String(total).padStart(2, "0")}
      </p>

      <button type="button" className="cv-foto-botao cv-foto-fechar" onClick={fechar} aria-label="Fechar">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
      <button type="button" className="cv-foto-botao cv-foto-anterior" onClick={() => ir(-1)} aria-label="Foto anterior">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 6-6 6 6 6" />
        </svg>
      </button>
      <button type="button" className="cv-foto-botao cv-foto-proxima" onClick={() => ir(1)} aria-label="Próxima foto">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m9 6 6 6-6 6" />
        </svg>
      </button>
    </div>,
    document.body,
  );
}
