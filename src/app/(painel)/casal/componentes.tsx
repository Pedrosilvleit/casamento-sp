import { formatarReais } from "@/lib/formato";
import { faixaDoSaldo, ROTULO_FAIXA, type Faixa } from "@/modulos/casal-calculo";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "2026-11" → "novembro de 2026" */
export function nomeDoMes(mes: string, comAno = true): string {
  const [ano, m] = mes.split("-").map(Number);
  return comAno ? `${MESES[m - 1]} de ${ano}` : MESES[m - 1];
}

/** "2026-11" → "nov/26" */
export function mesCurto(mes: string): string {
  const [ano, m] = mes.split("-").map(Number);
  return `${MESES[m - 1].slice(0, 3)}/${String(ano).slice(2)}`;
}

/** Valor do saldo pintado com a cor da faixa (as cores da planilha do Pedro). */
export function Saldo({ valor, faixa, grande = false }: { valor: number; faixa?: Faixa; grande?: boolean }) {
  const f = faixa ?? faixaDoSaldo(valor);
  return (
    <span className={`saldo-faixa faixa-${f}${grande ? " saldo-grande" : ""}`} title={ROTULO_FAIXA[f]}>
      {formatarReais(valor)}
    </span>
  );
}

/** Legenda das cores do saldo. */
export function LegendaFaixas() {
  const faixas: Faixa[] = ["muito-negativo", "negativo", "atencao", "bom", "otimo"];
  return (
    <ul className="legenda-faixas" aria-label="Cores do saldo">
      {faixas.map((f) => (
        <li key={f}>
          <i className={`faixa-${f}`} /> {ROTULO_FAIXA[f]}
        </li>
      ))}
    </ul>
  );
}
