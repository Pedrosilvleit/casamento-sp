"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icone } from "@/componentes/Icone";
import { COOKIE_ORDEM_INICIO } from "@/modulos/preferencias";

export interface ItemWidget {
  id: string;
  tamanho: "inteiro" | "metade" | "terco";
  rotulo: string;
  conteudo: ReactNode;
}

/** Quanto segurar antes de "pegar" o widget (ms). No celular é mais, para não atrapalhar a rolagem. */
const SEGURAR_MOUSE = 280;
const SEGURAR_TOQUE = 450;
const SEGURAR_TOQUE_ORGANIZANDO = 180;
/** Mexeu mais que isso antes do tempo: é rolagem ou clique, não arraste. */
const TOLERANCIA = 8;
/** Perto da borda da tela, a página rola sozinha enquanto arrasta. */
const BORDA_ROLAGEM = 90;

const LEVANTADO = "scale(1.035) rotate(-1.4deg)";

function salvarOrdem(ordem: string[], todos: string[]) {
  // Guarda também os escondidos, na posição relativa de hoje.
  const completa = [...ordem, ...todos.filter((id) => !ordem.includes(id))];
  try {
    document.cookie = `${COOKIE_ORDEM_INICIO}=${completa.join(",")}; path=/; max-age=${60 * 60 * 24 * 400}; samesite=lax`;
  } catch {
    // sem cookie: a ordem vale só até recarregar
  }
}

function semMovimento() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface Espera {
  id: string;
  pointerId: number;
  x: number;
  y: number;
  toque: boolean;
  timer: number;
}

interface Arraste {
  id: string;
  pointerId: number;
  toque: boolean;
  /** Onde o widget foi pego (em relação ao canto dele). */
  pegaX: number;
  pegaY: number;
  x: number;
  y: number;
}

/**
 * Widgets do Início que dá para reordenar arrastando.
 * Computador: clicar, segurar e arrastar; ao soltar, o widget assenta balançando.
 * Celular: tocar e segurar entra no "modo organizar" (os widgets tremem), com setas e "Pronto".
 * A ordem fica num cookie: cada aparelho tem a sua.
 */
export function OrdenarWidgets({
  itens,
  todos,
  padrao,
}: {
  itens: ItemWidget[];
  /** Todos os widgets na ordem do aparelho, inclusive os escondidos. */
  todos: string[];
  /** Ordem original do app ("Ordem original"). */
  padrao: string[];
}) {
  const ids = itens.map((i) => i.id).join(",");
  const [ordem, setOrdem] = useState(() => itens.map((i) => i.id));
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [organizando, setOrganizando] = useState(false);

  const container = useRef<HTMLDivElement>(null);
  const slots = useRef(new Map<string, HTMLDivElement>());
  const espera = useRef<Espera | null>(null);
  const arraste = useRef<Arraste | null>(null);
  const posicoesAntes = useRef<Map<string, { x: number; y: number }> | null>(null);
  const ignorarClique = useRef(false);
  const rolagem = useRef<number | null>(null);
  const ordemAtual = useRef(ordem);
  ordemAtual.current = ordem;

  // Widget ligado/desligado no servidor: volta para a ordem que veio de lá.
  useEffect(() => {
    setOrdem(ids ? ids.split(",") : []);
  }, [ids]);

  const porId = new Map(itens.map((i) => [i.id, i]));

  const posicoes = () => {
    const mapa = new Map<string, { x: number; y: number }>();
    for (const [id, el] of slots.current) mapa.set(id, { x: el.offsetLeft, y: el.offsetTop });
    return mapa;
  };

  const mudarOrdem = useCallback((nova: string[]) => {
    if (nova.join(",") === ordemAtual.current.join(",")) return;
    posicoesAntes.current = posicoes();
    setOrdem(nova);
  }, []);

  /** Põe o widget levantado embaixo do dedo/mouse (mesmo depois de ele mudar de lugar na grade). */
  const posicionarLevantado = useCallback(() => {
    const a = arraste.current;
    const el = a && slots.current.get(a.id);
    const caixa = container.current?.getBoundingClientRect();
    if (!a || !el || !caixa) return;
    const dx = a.x - a.pegaX - caixa.left - el.offsetLeft;
    const dy = a.y - a.pegaY - caixa.top - el.offsetTop;
    el.style.transform = `translate(${dx}px, ${dy}px) ${LEVANTADO}`;
  }, []);

  // Os outros widgets deslizam até o lugar novo (FLIP) em vez de pular.
  useLayoutEffect(() => {
    const antes = posicoesAntes.current;
    posicoesAntes.current = null;
    if (antes && !semMovimento()) {
      for (const [id, el] of slots.current) {
        if (id === arraste.current?.id) continue;
        const a = antes.get(id);
        if (!a) continue;
        const dx = a.x - el.offsetLeft;
        const dy = a.y - el.offsetTop;
        if (dx || dy) {
          el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], {
            duration: 260,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
          });
        }
      }
    }
    posicionarLevantado();
  }, [ordem, posicionarLevantado]);

  /** Qual posição o widget arrastado deve ocupar, pelo ponto onde está o dedo/mouse. */
  const procurarLugar = useCallback(() => {
    const a = arraste.current;
    const caixa = container.current?.getBoundingClientRect();
    if (!a || !caixa) return;
    for (const [id, el] of slots.current) {
      if (id === a.id) continue;
      const esquerda = caixa.left + el.offsetLeft;
      const topo = caixa.top + el.offsetTop;
      if (a.x < esquerda || a.x > esquerda + el.offsetWidth || a.y < topo || a.y > topo + el.offsetHeight) continue;
      // Widget lado a lado: decide pela metade horizontal; widget inteiro: pela vertical.
      const ladoALado = el.offsetWidth < caixa.width * 0.75;
      const depois = ladoALado ? a.x > esquerda + el.offsetWidth / 2 : a.y > topo + el.offsetHeight / 2;
      const sem = ordemAtual.current.filter((x) => x !== a.id);
      const alvo = sem.indexOf(id) + (depois ? 1 : 0);
      mudarOrdem([...sem.slice(0, alvo), a.id, ...sem.slice(alvo)]);
      return;
    }
  }, [mudarOrdem]);

  const rolarPelaBorda = useCallback(() => {
    const a = arraste.current;
    if (!a) {
      rolagem.current = null;
      return;
    }
    const altura = window.innerHeight;
    const passo = a.y < BORDA_ROLAGEM ? -(BORDA_ROLAGEM - a.y) / 6 : a.y > altura - BORDA_ROLAGEM ? (a.y - (altura - BORDA_ROLAGEM)) / 6 : 0;
    if (passo) {
      window.scrollBy(0, passo);
      posicionarLevantado();
      procurarLugar();
    }
    rolagem.current = requestAnimationFrame(rolarPelaBorda);
  }, [posicionarLevantado, procurarLugar]);

  // ---------- eventos do documento enquanto segura/arrasta ----------

  const aoMover = useCallback(
    (e: PointerEvent) => {
      const s = espera.current;
      if (s && e.pointerId === s.pointerId) {
        if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > TOLERANCIA) cancelarEspera();
        return;
      }
      const a = arraste.current;
      if (!a || e.pointerId !== a.pointerId) return;
      a.x = e.clientX;
      a.y = e.clientY;
      posicionarLevantado();
      procurarLugar();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [posicionarLevantado, procurarLugar],
  );

  /** Enquanto arrasta com o dedo, a página não rola (quem rola é o arraste perto da borda). */
  const bloquearRolagem = useCallback((e: TouchEvent) => {
    if (arraste.current) e.preventDefault();
  }, []);

  const aoSoltar = useCallback(
    (e: PointerEvent) => {
      if (espera.current && e.pointerId === espera.current.pointerId) {
        cancelarEspera();
        return;
      }
      const a = arraste.current;
      if (!a || e.pointerId !== a.pointerId) return;
      soltar();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  function tirarOuvintes() {
    document.removeEventListener("pointermove", aoMover);
    document.removeEventListener("pointerup", aoSoltar);
    document.removeEventListener("pointercancel", aoSoltar);
    document.removeEventListener("touchmove", bloquearRolagem);
  }

  function cancelarEspera() {
    if (espera.current) window.clearTimeout(espera.current.timer);
    espera.current = null;
    if (!arraste.current) tirarOuvintes();
  }

  function pegar() {
    const s = espera.current;
    espera.current = null;
    const el = s && slots.current.get(s.id);
    if (!s || !el) return;
    const r = el.getBoundingClientRect();
    arraste.current = { id: s.id, pointerId: s.pointerId, toque: s.toque, pegaX: s.x - r.left, pegaY: s.y - r.top, x: s.x, y: s.y };
    ignorarClique.current = true;
    window.getSelection()?.removeAllRanges();
    if (s.toque) {
      setOrganizando(true);
      navigator.vibrate?.(12);
    }
    setArrastando(s.id);
    el.style.transition = "transform 0.18s cubic-bezier(0.2, 0.8, 0.2, 1)";
    el.style.transform = LEVANTADO;
    window.setTimeout(() => {
      el.style.transition = "";
    }, 180);
    rolagem.current = requestAnimationFrame(rolarPelaBorda);
  }

  /** Solta: o widget desce até o lugar e balança um pouco antes de parar. */
  function soltar() {
    const a = arraste.current;
    arraste.current = null;
    tirarOuvintes();
    if (rolagem.current) cancelAnimationFrame(rolagem.current);
    rolagem.current = null;
    setArrastando(null);
    if (!a) return;
    const el = slots.current.get(a.id);
    if (el) {
      const de = el.style.transform || LEVANTADO;
      el.style.transform = "";
      balancar(el, de);
    }
    salvarOrdem(ordemAtual.current, todos);
    // o clique que vem junto com o soltar não deve abrir o link de baixo
    window.setTimeout(() => (ignorarClique.current = false), 50);
  }

  function balancar(el: HTMLElement, de = "none") {
    if (semMovimento()) return;
    el.animate(
      [
        { transform: de },
        { transform: "translate(0, 0) scale(0.985) rotate(1.6deg)", offset: 0.45 },
        { transform: "scale(1.008) rotate(-1deg)", offset: 0.65 },
        { transform: "rotate(0.45deg)", offset: 0.82 },
        { transform: "none" },
      ],
      { duration: 620, easing: "cubic-bezier(0.25, 0.8, 0.25, 1)" },
    );
  }

  useEffect(() => () => tirarOuvintes(), []); // eslint-disable-line react-hooks/exhaustive-deps

  function aoApertar(e: React.PointerEvent, id: string) {
    if (e.button !== 0 || arraste.current || espera.current) return;
    if ((e.target as HTMLElement).closest("[data-organizar]")) return;
    const toque = e.pointerType !== "mouse";
    const tempo = !toque ? SEGURAR_MOUSE : organizando ? SEGURAR_TOQUE_ORGANIZANDO : SEGURAR_TOQUE;
    espera.current = { id, pointerId: e.pointerId, x: e.clientX, y: e.clientY, toque, timer: window.setTimeout(pegar, tempo) };
    document.addEventListener("pointermove", aoMover);
    document.addEventListener("pointerup", aoSoltar);
    document.addEventListener("pointercancel", aoSoltar);
    document.addEventListener("touchmove", bloquearRolagem, { passive: false });
  }

  /** Setas do modo organizar: sobe ou desce uma posição. */
  function moverUm(id: string, passo: -1 | 1) {
    const lista = [...ordemAtual.current];
    const i = lista.indexOf(id);
    const j = i + passo;
    if (j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
    mudarOrdem(lista);
    salvarOrdem(lista, todos);
    const el = slots.current.get(id);
    if (el) window.setTimeout(() => balancar(el), 200);
  }

  function restaurar() {
    mudarOrdem(padrao.filter((id) => ordemAtual.current.includes(id)));
    try {
      document.cookie = `${COOKIE_ORDEM_INICIO}=; path=/; max-age=0; samesite=lax`;
    } catch {
      // nada
    }
  }

  return (
    <>
      <div
        ref={container}
        className={`painel-widgets${organizando ? " organizando" : ""}${arrastando ? " com-arraste" : ""}`}
        onClickCapture={(e) => {
          // No modo organizar, tocar num widget não abre nada (só as setas e o "Pronto" funcionam).
          if (ignorarClique.current || (organizando && !(e.target as HTMLElement).closest("[data-organizar]"))) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        onContextMenu={(e) => {
          if (espera.current || arraste.current || organizando) e.preventDefault();
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {ordem.map((id, i) => {
          const item = porId.get(id);
          if (!item) return null;
          return (
            <div
              key={id}
              ref={(el) => {
                if (el) slots.current.set(id, el);
                else slots.current.delete(id);
              }}
              className={`widget-slot widget-slot-${item.tamanho}${arrastando === id ? " levantado" : ""}`}
              style={{ "--atraso-tremer": `${(i % 4) * -0.11}s` } as React.CSSProperties}
              onPointerDown={(e) => aoApertar(e, id)}
            >
              {item.conteudo}
              {organizando && (
                <div className="organizar-setas" data-organizar>
                  <button type="button" className="botao-icone" aria-label={`Subir ${item.rotulo}`} disabled={i === 0} onClick={() => moverUm(id, -1)}>
                    <Icone nome="seta" tamanho={18} className="seta-cima" />
                  </button>
                  <button
                    type="button"
                    className="botao-icone"
                    aria-label={`Descer ${item.rotulo}`}
                    disabled={i === ordem.length - 1}
                    onClick={() => moverUm(id, 1)}
                  >
                    <Icone nome="seta" tamanho={18} className="seta-baixo" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {organizando &&
        // Direto no <body>: dentro da página, a animação de entrada da tela tira o "fixed" do lugar.
        createPortal(
        <div className="organizar-barra" data-organizar role="region" aria-label="Organizando o início">
          <span>Arraste ou use as setas para mudar a ordem</span>
          <button type="button" className="secundario botao-pequeno" onClick={restaurar}>
            Ordem original
          </button>
          <button type="button" className="botao-pequeno" onClick={() => setOrganizando(false)}>
            Pronto
          </button>
        </div>,
          document.body,
        )}
    </>
  );
}
