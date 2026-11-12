"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { formatar, type Formato } from "@/lib/formato-grafico";

/**
 * Gráficos do painel (sem biblioteca): barras, colunas, linha, barra segmentada e medidor.
 * Seguem o guia de visualização: marcas finas, cantos de 4px na ponta, grade discreta,
 * dica ao passar o mouse ou focar pelo teclado, e sempre uma tabela com os mesmos números.
 * Cores das séries: --serie-1 (azul), --serie-2 (laranja), --serie-3 (água), validadas
 * para daltonismo nos temas claro e escuro.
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

// ---------- dica (tooltip) ----------

interface ConteudoDica {
  titulo: string;
  linhas: { valor: string; rotulo: string; cor?: string }[];
}

function useDica() {
  const [dica, setDica] = useState<(ConteudoDica & { x: number; y: number }) | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const mostrar = (c: ConteudoDica, evento: { clientX: number; clientY: number } | HTMLElement) => {
    const base = caixa.current?.getBoundingClientRect();
    if (!base) return;
    let x: number;
    let y: number;
    if (evento instanceof HTMLElement) {
      const r = evento.getBoundingClientRect();
      x = r.left + r.width / 2 - base.left;
      y = r.top - base.top;
    } else {
      x = evento.clientX - base.left;
      y = evento.clientY - base.top;
    }
    setDica({ ...c, x, y });
  };
  const esconder = () => setDica(null);
  const largura = caixa.current?.clientWidth ?? 0;
  const elemento = dica ? (
    <div
      className="dica-grafico"
      role="status"
      style={{ left: Math.min(Math.max(dica.x, 70), Math.max(70, largura - 70)), top: dica.y }}
    >
      <span className="dica-titulo">{dica.titulo}</span>
      {dica.linhas.map((l, i) => (
        <span key={i} className="dica-linha">
          {l.cor && <i className={`chave-linha ${l.cor}`} />}
          <strong>{l.valor}</strong> {l.rotulo}
        </span>
      ))}
    </div>
  ) : null;
  return { caixa, mostrar, esconder, elemento };
}

/** Atributos para uma marca reagir a mouse, toque e teclado. */
function marcaInterativa(conteudo: ConteudoDica, d: ReturnType<typeof useDica>) {
  return {
    tabIndex: 0,
    "aria-label": `${conteudo.titulo}: ${conteudo.linhas.map((l) => `${l.valor} ${l.rotulo}`).join(", ")}`,
    onPointerMove: (e: React.PointerEvent) => d.mostrar(conteudo, e),
    onPointerLeave: d.esconder,
    onFocus: (e: React.FocusEvent<HTMLElement>) => d.mostrar(conteudo, e.currentTarget),
    onBlur: d.esconder,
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
  itens: { id: string; rotulo: string; valor: number; detalhe?: string }[];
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
          const conteudo = {
            titulo: i.rotulo,
            linhas: [
              { valor: formatar(i.valor, formato), rotulo: rotuloValor ?? "", cor: serie },
              ...(i.detalhe ? [{ valor: "", rotulo: i.detalhe }] : []),
            ],
          };
          return (
            <li key={i.id} className="barra-ranking" {...marcaInterativa(conteudo, d)}>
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
  dados: { rotulo: string; titulo: string; valor: number; destaque?: boolean }[];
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
            const conteudo = { titulo: x.titulo, linhas: [{ valor: formatar(x.valor, formato), rotulo: rotuloValor ?? "", cor: serie }] };
            return (
              <div key={x.rotulo + x.titulo} className="coluna" {...marcaInterativa(conteudo, d)}>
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
  pontos: { rotulo: string; titulo: string; valor: number; faixa: string; rotuloFaixa: string }[];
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
    linhas: [
      { valor: formatar(pontos[i].valor, formato), rotulo: "no fim do mês", cor: "serie-1" },
      { valor: "", rotulo: pontos[i].rotuloFaixa },
    ],
  });

  // A régua vertical encontra o mês mais próximo do mouse.
  const aoMover = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    let melhor = 0;
    pontos.forEach((_, i) => {
      if (Math.abs(x(i) - px) < Math.abs(x(melhor) - px)) melhor = i;
    });
    setAtivo(melhor);
    d.mostrar(conteudoDe(melhor), e);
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
            onPointerMove={aoMover}
            onPointerLeave={() => {
              setAtivo(null);
              d.esconder();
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
            {ativo !== null && <line x1={x(ativo)} x2={x(ativo)} y1={margem.topo} y2={altura - margem.base} className="regua" />}
            {pontos.map((p, i) => (
              <circle
                key={p.rotulo}
                cx={x(i)}
                cy={y(p.valor)}
                r={ativo === i ? 6 : 4.5}
                className={`marcador faixa-${p.faixa}`}
                tabIndex={0}
                aria-label={`${p.titulo}: ${formatar(p.valor, formato)} (${p.rotuloFaixa})`}
                onFocus={(e) => {
                  setAtivo(i);
                  d.mostrar(conteudoDe(i), e.currentTarget as unknown as HTMLElement);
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
  partes: { rotulo: string; valor: number; classe: string }[];
  formato?: Formato;
  unidade?: string;
}) {
  const d = useDica();
  const total = partes.reduce((t, p) => t + p.valor, 0);
  const pct = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0);
  return (
    <div className="grafico" ref={d.caixa}>
      <div className="segmentada" role="img" aria-label={partes.map((p) => `${p.rotulo}: ${p.valor} (${pct(p.valor)}%)`).join(", ")}>
        {total === 0 && <span className="segmento vazio" style={{ flex: 1 }} />}
        {partes
          .filter((p) => p.valor > 0)
          .map((p) => (
            <span
              key={p.rotulo}
              className={`segmento ${p.classe}`}
              style={{ flex: p.valor }}
              {...marcaInterativa(
                { titulo: p.rotulo, linhas: [{ valor: formatar(p.valor, formato), rotulo: `${unidade} · ${pct(p.valor)}%`, cor: p.classe }] },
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
}: {
  valor: number;
  total: number;
  formato: Formato;
  titulo: string;
  classe?: string;
  rodape?: ReactNode;
}) {
  const d = useDica();
  const p = total > 0 ? Math.min(100, Math.max(0, (valor / total) * 100)) : 0;
  return (
    <div className="grafico medidor" ref={d.caixa}>
      <div
        className={`medidor-trilho ${classe}`}
        {...marcaInterativa(
          { titulo, linhas: [{ valor: formatar(valor, formato), rotulo: `de ${formatar(total, formato)} (${Math.round(p)}%)`, cor: classe }] },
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
