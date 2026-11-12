"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { formatar, type Formato } from "@/lib/formato-grafico";

/**
 * Gráficos do painel (sem biblioteca): barras, colunas, linha, barra segmentada e medidor.
 * Seguem o guia de visualização: marcas finas, cantos de 4px na ponta, grade discreta,
 * dica ao passar o mouse ou focar pelo teclado, e sempre uma tabela com os mesmos números.
 * Cores das séries: --serie-1 (azul), --serie-2 (laranja), --serie-3 (água), validadas
 * para daltonismo nos temas claro e escuro.
 *
 * Ir para o dado: cada marca pode ter um `href`.
 * - Mouse: passar mostra a dica; clicar abre o dado.
 * - Toque: o 1º toque mostra a dica ("toque de novo para abrir"); o 2º toque na mesma marca abre.
 * - Teclado: focar mostra a dica; Enter abre.
 */

export type Serie = "serie-1" | "serie-2" | "serie-3";

/** Valores curtos para eixos: 1.234 → 1,2 mil; 25.000 → 25 mil. */
function curto(valor: number, formato: Formato): string {
  const abs = Math.abs(valor);
  const sinal = valor < 0 ? "−" : "";
  const prefixo = formato === "reais" ? "R$ " : "";
  if (abs >= 1_000_000) return `${sinal}${prefixo}${(abs / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
  if (abs >= 10_000) return `${sinal}${prefixo}${Math.round(abs / 1000).toLocaleString("pt-BR")} mil`;
  if (abs >= 1_000) return `${sinal}${prefixo}${(abs / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return `${sinal}${prefixo}${Math.round(abs).toLocaleString("pt-BR")}`;
}

/** Divisões "redondas" do eixo (0, 500, 1.000…) que cobrem de min a max. */
function divisoes(min: number, max: number, quantas = 4): number[] {
  const faixa = Math.max(1, max - min);
  const passoBruto = faixa / quantas;
  const potencia = 10 ** Math.floor(Math.log10(passoBruto));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= passoBruto) ?? potencia * 10;
  const inicio = Math.floor(min / passo) * passo;
  const fim = Math.ceil(max / passo) * passo;
  const saida: number[] = [];
  for (let v = inicio; v <= fim + passo / 2; v += passo) saida.push(Math.round(v * 100) / 100);
  return saida;
}

// ---------- dica (tooltip) e navegação ----------

interface ConteudoDica {
  titulo: string;
  linhas: { valor: string; rotulo: string; cor?: string }[];
  href?: string;
}

type Ponteiro = "mouse" | "touch" | "pen";

/**
 * A dica de um gráfico: aparece junto do ponto, mas sempre inteira dentro do gráfico
 * (mede o próprio tamanho; sem espaço em cima, aparece embaixo).
 */
function useDica() {
  const router = useRouter();
  const [dica, setDica] = useState<(ConteudoDica & { chave: string; x: number; y: number; toque: boolean }) | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const balao = useRef<HTMLDivElement>(null);
  const ponteiro = useRef<Ponteiro>("mouse");

  const posicaoDe = (alvo: { clientX: number; clientY: number } | Element) => {
    const base = caixa.current?.getBoundingClientRect();
    if (!base) return { x: 0, y: 0 };
    if (alvo instanceof Element) {
      const r = alvo.getBoundingClientRect();
      return { x: r.left + r.width / 2 - base.left, y: r.top - base.top };
    }
    return { x: alvo.clientX - base.left, y: alvo.clientY - base.top };
  };

  const mostrar = (chave: string, c: ConteudoDica, alvo: { clientX: number; clientY: number } | Element) =>
    setDica({ ...c, chave, ...posicaoDe(alvo), toque: ponteiro.current !== "mouse" });

  const esconder = () => setDica(null);

  // Encaixa a dica dentro do gráfico depois de medir o tamanho dela.
  useLayoutEffect(() => {
    const el = balao.current;
    const base = caixa.current;
    if (!el || !base || !dica) return;
    const largura = el.offsetWidth;
    const altura = el.offsetHeight;
    // Limites: o cartão do widget (gráficos pequenos, como o medidor, podem ser mais estreitos que a dica)
    // e a tela.
    const rBase = base.getBoundingClientRect();
    const rCartao = (base.closest(".widget, .cartao") ?? base).getBoundingClientRect();
    const margem = 4;
    const minimo = Math.max(rCartao.left, 0) - rBase.left + margem;
    const maximo = Math.min(rCartao.right, window.innerWidth) - rBase.left - largura - margem;
    const esquerda = Math.max(minimo, Math.min(dica.x - largura / 2, maximo));
    const emCima = dica.y - altura - 12;
    const topo = emCima >= -8 ? emCima : dica.y + 18; // sem espaço em cima: embaixo do ponto
    el.style.left = `${esquerda}px`;
    el.style.top = `${topo}px`;
    el.style.visibility = "visible";
  }, [dica]);

  // No celular, tocar fora do gráfico fecha a dica.
  useEffect(() => {
    if (!dica) return;
    const fora = (e: PointerEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setDica(null);
    };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [dica]);

  /** Clique/toque numa marca: mouse abre o dado; toque mostra a dica e só o 2º toque abre. */
  const ativar = (chave: string, c: ConteudoDica, alvo: { clientX: number; clientY: number } | Element) => {
    if (!c.href) return mostrar(chave, c, alvo);
    if (ponteiro.current === "mouse" || dica?.chave === chave) {
      router.push(c.href);
      return;
    }
    mostrar(chave, c, alvo);
  };

  const elemento = dica ? (
    <div ref={balao} className="dica-grafico" role="status" style={{ left: 0, top: 0, visibility: "hidden" }}>
      <span className="dica-titulo">{dica.titulo}</span>
      {dica.linhas.map((l, i) => (
        <span key={i} className="dica-linha">
          {l.cor && <i className={`chave-linha ${l.cor}`} />}
          {l.valor && <strong>{l.valor}</strong>} {l.rotulo}
        </span>
      ))}
      {dica.href && <span className="dica-abrir">{dica.toque ? "Toque de novo para abrir →" : "Clique para abrir →"}</span>}
    </div>
  ) : null;

  return { caixa, ponteiro, mostrar, esconder, ativar, elemento, chaveAtiva: dica?.chave ?? null };
}

/** Atributos para uma marca reagir a mouse, toque e teclado (e abrir o dado, se tiver `href`). */
function marcaInterativa(chave: string, conteudo: ConteudoDica, d: ReturnType<typeof useDica>) {
  return {
    tabIndex: 0,
    role: conteudo.href ? "link" : undefined,
    "aria-label": `${conteudo.titulo}: ${conteudo.linhas.map((l) => `${l.valor} ${l.rotulo}`).join(", ")}${conteudo.href ? ". Abrir." : ""}`,
    "data-ativa": d.chaveAtiva === chave ? "" : undefined,
    onPointerDown: (e: React.PointerEvent) => {
      d.ponteiro.current = (e.pointerType || "mouse") as Ponteiro;
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") d.mostrar(chave, conteudo, e);
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") d.esconder();
    },
    onClick: (e: React.MouseEvent) => d.ativar(chave, conteudo, e),
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === "Enter" && conteudo.href) d.ativar(chave, { ...conteudo }, e.currentTarget);
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      if (e.currentTarget.matches(":focus-visible")) d.mostrar(chave, conteudo, e.currentTarget);
    },
    onBlur: () => d.esconder(),
  };
}

// ---------- tabela (mesmos números, sem depender de cor ou do mouse) ----------

export function TabelaDados({ cabecalho, linhas }: { cabecalho: string[]; linhas: (string | number)[][] }) {
  if (linhas.length === 0) return null;
  return (
    <details className="ver-tabela">
      <summary>Ver em tabela</summary>
      <div className="rolagem">
        <table className="tabela">
          <thead>
            <tr>
              {cabecalho.map((c, i) => (
                <th key={i} className={i > 0 ? "valor" : undefined}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((l, i) => (
              <tr key={i}>
                {l.map((c, j) => (
                  <td key={j} className={j > 0 ? "valor" : undefined}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

// ---------- barras horizontais ordenadas ----------

export function BarrasRanking({
  itens,
  formato,
  serie = "serie-1",
  rotuloValor,
}: {
  itens: { id: string; rotulo: string; valor: number; detalhe?: string; href?: string }[];
  formato: Formato;
  serie?: Serie;
  /** Texto curto depois do valor na dica (ex.: "convidados"). */
  rotuloValor?: string;
}) {
  const d = useDica();
  const max = Math.max(...itens.map((i) => i.valor), 1);
  return (
    <div className="grafico" ref={d.caixa}>
      <ul className="barras-ranking">
        {itens.map((i) => {
          const conteudo: ConteudoDica = {
            titulo: i.rotulo,
            href: i.href,
            linhas: [
              { valor: formatar(i.valor, formato), rotulo: rotuloValor ?? "", cor: serie },
              ...(i.detalhe ? [{ valor: "", rotulo: i.detalhe }] : []),
            ],
          };
          return (
            <li key={i.id} className={`barra-ranking${i.href ? " clicavel" : ""}`} {...marcaInterativa(i.id, conteudo, d)}>
              <span className="barra-nome">{i.rotulo}</span>
              <span className="barra-trilho">
                <span className={`barra-marca ${serie}`} style={{ width: `${Math.max(2, (i.valor / max) * 100)}%` }} />
              </span>
              <span className="barra-valor">{formatar(i.valor, formato === "pessoas" ? "numero" : formato)}</span>
            </li>
          );
        })}
      </ul>
      {d.elemento}
    </div>
  );
}

// ---------- colunas (valores no tempo) ----------

export function Colunas({
  dados,
  formato,
  serie = "serie-1",
  rotuloValor,
}: {
  dados: { rotulo: string; titulo: string; valor: number; destaque?: boolean; href?: string }[];
  formato: Formato;
  serie?: Serie;
  rotuloValor?: string;
}) {
  const d = useDica();
  const valores = dados.map((x) => x.valor);
  const marcas = divisoes(Math.min(0, ...valores), Math.max(0, ...valores));
  const min = marcas[0];
  const max = marcas[marcas.length - 1];
  const y = (v: number) => ((v - min) / (max - min || 1)) * 100;
  return (
    <div className="grafico" ref={d.caixa}>
      <div className="colunas-area">
        <div className="colunas-grade" aria-hidden="true">
          {marcas.map((m) => (
            <span key={m} style={{ bottom: `${y(m)}%` }} className={m === 0 ? "linha-zero" : undefined}>
              <small>{curto(m, formato)}</small>
            </span>
          ))}
        </div>
        <div className="colunas">
          {dados.map((x) => {
            const base = y(0);
            const topo = y(x.valor);
            const chave = x.rotulo + x.titulo;
            const conteudo: ConteudoDica = {
              titulo: x.titulo,
              href: x.href,
              linhas: [{ valor: formatar(x.valor, formato), rotulo: rotuloValor ?? "", cor: serie }],
            };
            return (
              <div key={chave} className={`coluna${x.href ? " clicavel" : ""}`} {...marcaInterativa(chave, conteudo, d)}>
                <span
                  className={`coluna-marca ${serie}${x.valor < 0 ? " negativa" : ""}${x.destaque && x.valor !== 0 ? " destaque" : ""}`}
                  style={{ bottom: `${Math.min(base, topo)}%`, height: `${Math.max(Math.abs(topo - base), x.valor === 0 ? 0 : 1)}%` }}
                />
              </div>
            );
          })}
        </div>
      </div>
      <div className="colunas-rotulos" aria-hidden="true">
        {dados.map((x, i) => (
          // Muitos meses: mostra um rótulo a cada tantos (a dica e a tabela têm todos).
          <span key={i}>{i % Math.max(1, Math.ceil(dados.length / 6)) === 0 ? x.rotulo : ""}</span>
        ))}
      </div>
      {d.elemento}
    </div>
  );
}

// ---------- linha (saldo projetado) ----------

function useLargura<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [largura, setLargura] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const obs = new ResizeObserver(([e]) => setLargura(e.contentRect.width));
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return { ref, largura };
}

export function LinhaSaldo({
  pontos,
  formato = "reais",
}: {
  /** `faixa` pinta o marcador (cores do saldo); `rotuloFaixa` vai na dica. */
  pontos: { rotulo: string; titulo: string; valor: number; faixa: string; rotuloFaixa: string; href?: string }[];
  formato?: Formato;
}) {
  const d = useDica();
  const { ref, largura } = useLargura<HTMLDivElement>();
  const [ativo, setAtivo] = useState<number | null>(null);
  const altura = 190;
  const margem = { esq: 64, dir: 14, topo: 12, base: 26 };
  const valores = pontos.map((p) => p.valor);
  const marcas = divisoes(Math.min(0, ...valores), Math.max(0, ...valores));
  const min = marcas[0];
  const max = marcas[marcas.length - 1];
  const largUtil = Math.max(10, largura - margem.esq - margem.dir);
  const x = (i: number) => margem.esq + (pontos.length <= 1 ? largUtil / 2 : (i / (pontos.length - 1)) * largUtil);
  const y = (v: number) => margem.topo + (1 - (v - min) / (max - min || 1)) * (altura - margem.topo - margem.base);
  const caminho = pontos.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.valor).toFixed(1)}`).join(" ");
  const area = pontos.length
    ? `${caminho} L${x(pontos.length - 1).toFixed(1)},${y(Math.max(min, 0)).toFixed(1)} L${x(0).toFixed(1)},${y(Math.max(min, 0)).toFixed(1)} Z`
    : "";

  const conteudoDe = (i: number): ConteudoDica => ({
    titulo: pontos[i].titulo,
    href: pontos[i].href,
    linhas: [
      { valor: formatar(pontos[i].valor, formato), rotulo: "no fim do mês", cor: "serie-1" },
      { valor: "", rotulo: pontos[i].rotuloFaixa },
    ],
  });

  // A régua vertical encontra o mês mais próximo do ponteiro.
  const maisProximo = (e: React.PointerEvent | React.MouseEvent) => {
    const r = (e.currentTarget as Element).getBoundingClientRect();
    const px = e.clientX - r.left;
    let melhor = 0;
    pontos.forEach((_, i) => {
      if (Math.abs(x(i) - px) < Math.abs(x(melhor) - px)) melhor = i;
    });
    return melhor;
  };
  const pontoNaTela = (i: number, e: React.PointerEvent | React.MouseEvent) => {
    const r = (e.currentTarget as Element).getBoundingClientRect();
    return { clientX: r.left + x(i), clientY: r.top + y(pontos[i].valor) };
  };

  return (
    <div className="grafico" ref={d.caixa}>
      <div ref={ref} className="linha-area">
        {largura > 0 && (
          <svg
            width={largura}
            height={altura}
            role="img"
            aria-label={`Saldo projetado: ${pontos.map((p) => `${p.titulo} ${formatar(p.valor, formato)}`).join("; ")}`}
            className={pontos.some((p) => p.href) ? "clicavel" : undefined}
            onPointerDown={(e) => {
              d.ponteiro.current = (e.pointerType || "mouse") as Ponteiro;
            }}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const i = maisProximo(e);
              setAtivo(i);
              d.mostrar(String(i), conteudoDe(i), pontoNaTela(i, e));
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== "mouse") return;
              setAtivo(null);
              d.esconder();
            }}
            onClick={(e) => {
              const i = maisProximo(e);
              setAtivo(i);
              d.ativar(String(i), conteudoDe(i), pontoNaTela(i, e));
            }}
          >
            {marcas.map((m) => (
              <g key={m}>
                <line x1={margem.esq} x2={largura - margem.dir} y1={y(m)} y2={y(m)} className={m === 0 ? "eixo-zero" : "grade"} />
                <text x={margem.esq - 8} y={y(m) + 4} className="rotulo-eixo" textAnchor="end">
                  {curto(m, formato)}
                </text>
              </g>
            ))}
            {pontos.map((p, i) =>
              i % Math.max(1, Math.ceil((pontos.length * 44) / largUtil)) === 0 || i === pontos.length - 1 ? (
                <text key={p.rotulo} x={x(i)} y={altura - 6} className="rotulo-eixo" textAnchor="middle">
                  {p.rotulo}
                </text>
              ) : null,
            )}
            <path d={area} className="linha-preenchimento" />
            {/* pathLength=1 permite "desenhar" a linha com uma animação de traço */}
            <path d={caminho} className="linha-traco" pathLength={1} />
            {ativo !== null && d.chaveAtiva !== null && (
              <line x1={x(ativo)} x2={x(ativo)} y1={margem.topo} y2={altura - margem.base} className="regua" />
            )}
            {pontos.map((p, i) => (
              <circle
                key={p.rotulo}
                cx={x(i)}
                cy={y(p.valor)}
                r={ativo === i && d.chaveAtiva !== null ? 6 : 4.5}
                className={`marcador faixa-${p.faixa}`}
                tabIndex={0}
                aria-label={`${p.titulo}: ${formatar(p.valor, formato)} (${p.rotuloFaixa})${p.href ? ". Abrir." : ""}`}
                onFocus={(e) => {
                  if (!(e.currentTarget as Element).matches(":focus-visible")) return;
                  setAtivo(i);
                  d.mostrar(String(i), conteudoDe(i), e.currentTarget);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && p.href) d.ativar(String(i), conteudoDe(i), e.currentTarget);
                }}
                onBlur={() => {
                  setAtivo(null);
                  d.esconder();
                }}
              />
            ))}
          </svg>
        )}
      </div>
      {d.elemento}
    </div>
  );
}

// ---------- barra segmentada (um todo em partes) ----------

export function BarraSegmentada({
  partes,
  formato = "numero",
  unidade = "",
}: {
  partes: { rotulo: string; valor: number; classe: string; href?: string }[];
  formato?: Formato;
  unidade?: string;
}) {
  const d = useDica();
  const total = partes.reduce((t, p) => t + p.valor, 0);
  const pct = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0);
  return (
    <div className="grafico" ref={d.caixa}>
      <div className="segmentada" role="group" aria-label={partes.map((p) => `${p.rotulo}: ${p.valor} (${pct(p.valor)}%)`).join(", ")}>
        {total === 0 && <span className="segmento vazio" style={{ flex: 1 }} />}
        {partes
          .filter((p) => p.valor > 0)
          .map((p) => (
            <span
              key={p.rotulo}
              className={`segmento ${p.classe}${p.href ? " clicavel" : ""}`}
              style={{ flex: p.valor }}
              {...marcaInterativa(
                p.rotulo,
                { titulo: p.rotulo, href: p.href, linhas: [{ valor: formatar(p.valor, formato), rotulo: `${unidade} · ${pct(p.valor)}%`, cor: p.classe }] },
                d,
              )}
            >
              {pct(p.valor) >= 12 && <em>{pct(p.valor)}%</em>}
            </span>
          ))}
      </div>
      <ul className="legenda-grafico">
        {partes.map((p) => (
          <li key={p.rotulo}>
            <i className={`chave-bloco ${p.classe}`} /> {p.rotulo} <strong>{formatar(p.valor, formato)}</strong>
          </li>
        ))}
      </ul>
      {d.elemento}
    </div>
  );
}

// ---------- medidor (um valor contra um limite) ----------

export function Medidor({
  valor,
  total,
  formato,
  titulo,
  classe = "serie-1",
  rodape,
  href,
}: {
  valor: number;
  total: number;
  formato: Formato;
  titulo: string;
  classe?: string;
  rodape?: ReactNode;
  href?: string;
}) {
  const d = useDica();
  const p = total > 0 ? Math.min(100, Math.max(0, (valor / total) * 100)) : 0;
  return (
    <div className="grafico medidor" ref={d.caixa}>
      <div
        className={`medidor-trilho ${classe}${href ? " clicavel" : ""}`}
        {...marcaInterativa(
          titulo,
          { titulo, href, linhas: [{ valor: formatar(valor, formato), rotulo: `de ${formatar(total, formato)} (${Math.round(p)}%)`, cor: classe }] },
          d,
        )}
      >
        <span className="medidor-marca" style={{ width: `${p}%` }} />
      </div>
      {rodape && <div className="medidor-rodape">{rodape}</div>}
      {d.elemento}
    </div>
  );
}
