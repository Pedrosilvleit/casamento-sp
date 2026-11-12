import { formatarReais } from "./formato";

/** Como um número aparece nos gráficos e indicadores (usado no servidor e no navegador). */
export type Formato = "reais" | "numero" | "pessoas";

export function formatar(valor: number, formato: Formato): string {
  if (formato === "reais") return formatarReais(valor);
  const n = new Intl.NumberFormat("pt-BR").format(valor);
  return formato === "pessoas" ? `${n} ${valor === 1 ? "pessoa" : "pessoas"}` : n;
}
