import { useId } from "react";

/* Desenhos da identidade: buganvília do Buffet, monograma S&P e o logo em círculo (opção A). */

/** Cores das brácteas: padrão (magenta), pôr do sol (laranja) e vinho. */
export const CORES_BUGANVILIA = {
  magenta: ["#D2007F", "#ED0D92", "#F27F8E"],
  laranja: ["#FF7A00", "#FFB703", "#F27F8E"],
  vinho: ["#8F0054", "#D2007F", "#ED0D92"],
  dourada: ["#FFB703", "#FF8834", "#F27F8E"],
} as const;
export type CorBuganvilia = keyof typeof CORES_BUGANVILIA;

const FOLHA_VERDE = "#3D901C";
const FOLHA_OLIVA = "#7D7F4E";

function Bractea({ cor, angulo, escala = 1 }: { cor: string; angulo: number; escala?: number }) {
  return (
    <g transform={`rotate(${angulo}) scale(${escala})`}>
      <path d="M0 0C-9-5-10-17-4-21 0-23 0-23 0-23S0-23 4-21C10-17 9-5 0 0Z" fill={cor} />
      <path d="M0 -2C-1 -9 -1 -15 0 -19" stroke="rgba(255,255,255,.45)" strokeWidth=".9" fill="none" />
    </g>
  );
}

/** Uma flor de buganvília (cinco brácteas e o miolo), para usar dentro de um <svg>. */
export function Flor({ x = 0, y = 0, escala = 1, cor = "magenta" }: { x?: number; y?: number; escala?: number; cor?: CorBuganvilia }) {
  const [a, b, c] = CORES_BUGANVILIA[cor];
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`} className="flor">
      <g className="flor-corpo">
        <Bractea cor={a} angulo={-62} />
        <Bractea cor={b} angulo={-22} escala={1.1} />
        <Bractea cor={c} angulo={20} />
        <Bractea cor={a} angulo={58} escala={0.9} />
        <Bractea cor={b} angulo={100} escala={0.8} />
        <circle r="2.4" fill="#FFB703" />
        <circle cx="-4" cy="-6" r="1.4" fill="#FFF3C4" />
        <circle cx="4" cy="-7" r="1.4" fill="#FFF3C4" />
      </g>
    </g>
  );
}

/** Uma folha, para usar dentro de um <svg>. */
export function Folha({ x = 0, y = 0, angulo = 0, escala = 1, oliva = false }: { x?: number; y?: number; angulo?: number; escala?: number; oliva?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angulo}) scale(${escala})`} className="folha">
      <path d="M0 0C-6-6-6-16 0-26 6-16 6-6 0 0Z" fill={oliva ? FOLHA_OLIVA : FOLHA_VERDE} />
      <path d="M0 -2L0 -22" stroke="rgba(255,255,255,.3)" strokeWidth=".8" />
    </g>
  );
}

/**
 * Ramo de buganvília decorativo (Entrar, cartão da contagem, estados vazios). Nunca atrás de texto que precise ser lido.
 * - "canto": ramo grande que desce do canto superior direito.
 * - "pe": ramo pequeno que sobe do canto inferior esquerdo.
 * - "trio": três flores lado a lado (estados vazios).
 * - "par": duas flores grandes (fundo do cartão da contagem).
 */
export function Buganvilia({ variante = "trio", className }: { variante?: "canto" | "pe" | "trio" | "par"; className?: string }) {
  if (variante === "canto") {
    return (
      <svg className={className} width="390" height="300" viewBox="0 0 390 300" aria-hidden="true">
        <path className="ramo" pathLength={1} d="M410 -10C340 30 300 70 270 150" stroke={FOLHA_VERDE} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path className="ramo" pathLength={1} d="M390 30C350 60 330 100 322 150" stroke={FOLHA_OLIVA} strokeWidth="2" fill="none" strokeLinecap="round" />
        <Folha x={330} y={56} angulo={200} escala={1.2} />
        <Folha x={300} y={100} angulo={150} escala={1.1} oliva />
        <Folha x={372} y={38} angulo={215} />
        <Folha x={276} y={140} angulo={120} oliva />
        <Flor x={346} y={54} escala={1.5} />
        <Flor x={296} y={108} escala={1.25} cor="laranja" />
        <Flor x={268} y={160} escala={1.05} cor="vinho" />
        <Flor x={392} y={120} escala={1.15} />
      </svg>
    );
  }
  if (variante === "pe") {
    return (
      <svg className={className} width="150" height="138" viewBox="0 0 260 240" aria-hidden="true">
        <path className="ramo" pathLength={1} d="M-10 250C40 210 70 170 80 110" stroke={FOLHA_VERDE} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <Folha x={40} y={190} angulo={20} escala={1.2} />
        <Folha x={66} y={150} angulo={60} escala={1.1} oliva />
        <Folha x={78} y={118} angulo={10} />
        <Flor x={30} y={205} escala={1.4} />
        <Flor x={74} y={142} escala={1.2} cor="laranja" />
        <Flor x={18} y={150} cor="vinho" />
      </svg>
    );
  }
  if (variante === "par") {
    return (
      <svg className={className} width="210" height="170" viewBox="0 0 210 170" aria-hidden="true">
        <Flor x={155} y={62} escala={2.5} cor="dourada" />
        <Flor x={60} y={30} escala={1.4} cor="vinho" />
      </svg>
    );
  }
  return (
    <svg className={className} width="120" height="44" viewBox="0 0 120 44" aria-hidden="true">
      <Flor x={30} y={30} />
      <Flor x={60} y={22} escala={1.25} cor="laranja" />
      <Flor x={92} y={30} escala={0.95} cor="vinho" />
    </svg>
  );
}

/** Monograma pequeno (cabeçalho): círculo com anel dourado, S e P em serifada e o "&" em magenta. */
export function Monograma({ tamanho = 44, className }: { tamanho?: number; className?: string }) {
  return (
    <svg className={className} width={tamanho} height={tamanho} viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="92" fill="var(--surf)" stroke="var(--ouro)" strokeWidth="5" />
      <text x="66" y="128" textAnchor="middle" fontFamily="var(--fonte-titulo-pilha)" fontWeight="600" fontSize="84" fill="var(--texto)">
        S
      </text>
      <text x="136" y="128" textAnchor="middle" fontFamily="var(--fonte-titulo-pilha)" fontWeight="600" fontSize="84" fill="var(--texto)">
        P
      </text>
      <text x="101" y="112" textAnchor="middle" fontFamily="var(--fonte-titulo-pilha)" fontStyle="italic" fontWeight="600" fontSize="44" fill="var(--primaria)">
        &amp;
      </text>
    </svg>
  );
}

/** Logo A (círculo): anel dourado duplo, nomes e data em arco, S & P e o ramo de buganvília cruzando o anel. */
export function LogoCirculo({ tamanho = 232, className }: { tamanho?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={className} width={tamanho} height={tamanho} viewBox="0 0 200 200" style={{ overflow: "visible" }} role="img" aria-label="Sophia & Pedro, 25 de julho de 2027">
      <defs>
        <path id={`${id}t`} d="M 30,100 A 70,70 0 0 1 170,100" />
        <path id={`${id}b`} d="M 22,100 A 78,78 0 0 0 178,100" />
      </defs>
      <circle className="logo-anel" cx="100" cy="100" r="92" fill="none" stroke="var(--ouro)" strokeWidth="1.6" pathLength={1} />
      <circle className="logo-anel logo-anel-2" cx="100" cy="100" r="86.5" fill="none" stroke="var(--ouro)" strokeWidth=".6" opacity=".7" pathLength={1} />
      <text className="logo-texto" fontFamily="var(--fonte-texto-pilha)" fontWeight="700" fontSize="8" letterSpacing="2.5" fill="var(--texto)">
        <textPath href={`#${id}t`} startOffset="44%" textAnchor="middle">
          SOPHIA &amp; PEDRO
        </textPath>
      </text>
      <text className="logo-texto" fontFamily="var(--fonte-texto-pilha)" fontWeight="700" fontSize="8.2" letterSpacing="3.4" fill="var(--suave)">
        <textPath href={`#${id}b`} startOffset="50%" textAnchor="middle">
          25 · 07 · 2027
        </textPath>
      </text>
      <text className="logo-texto" x="70" y="126" textAnchor="middle" fontFamily="var(--fonte-titulo-pilha)" fontWeight="500" fontSize="82" fill="var(--texto)">
        S
      </text>
      <text className="logo-texto" x="132" y="126" textAnchor="middle" fontFamily="var(--fonte-titulo-pilha)" fontWeight="500" fontSize="82" fill="var(--texto)">
        P
      </text>
      <text className="logo-texto" x="101" y="112" textAnchor="middle" fontFamily="var(--fonte-titulo-pilha)" fontStyle="italic" fontWeight="500" fontSize="40" fill="var(--ouro)">
        &amp;
      </text>
      <path className="ramo" d="M142 74C156 64 168 54 176 38" stroke={FOLHA_VERDE} strokeWidth="1.6" fill="none" strokeLinecap="round" pathLength={1} />
      <Folha x={150} y={70} angulo={40} escala={0.5} />
      <Folha x={158} y={62} angulo={72} escala={0.45} oliva />
      <Folha x={166} y={52} angulo={-10} escala={0.45} />
      <Flor x={176} y={38} escala={0.58} />
      <Flor x={160} y={55} escala={0.38} cor="laranja" />
      <path d="M40 150C34 156 30 160 28 166" stroke={FOLHA_OLIVA} strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <Folha x={36} y={156} angulo={-140} escala={0.42} oliva />
      <Folha x={32} y={162} angulo={-100} escala={0.36} />
    </svg>
  );
}
