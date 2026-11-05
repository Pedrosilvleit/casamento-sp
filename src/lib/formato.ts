/** Formata um valor em reais: 1234.5 → "R$ 1.234,50"; -10 → "-R$ 10,00". */
export function formatarReais(valor: number): string {
  const centavos = Math.round(Math.abs(valor) * 100);
  const inteiro = Math.floor(centavos / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const decimal = (centavos % 100).toString().padStart(2, "0");
  return `${valor < 0 && centavos > 0 ? "-" : ""}R$ ${inteiro},${decimal}`;
}

/** Converte texto da planilha em número: aceita "1234.56", "1234,56" e "R$ 1.234,56". Vazio → 0. */
export function lerValor(texto: string): number {
  const limpo = texto.replace(/R\$\s?/i, "").trim();
  if (limpo === "") return 0;
  const normalizado = limpo.includes(",")
    ? limpo.replace(/\./g, "").replace(",", ".")
    : limpo;
  const numero = Number(normalizado);
  if (Number.isNaN(numero)) throw new Error(`Valor inválido: "${texto}"`);
  return numero;
}

/** Valor para gravar na planilha: número com duas casas, sem símbolo. 52000 → "52000.00". */
export function valorParaPlanilha(valor: number): string {
  return valor.toFixed(2);
}

/** Formata uma data ISO (AAAA-MM-DD) como DD/MM/AAAA. Vazio → "". */
export function formatarData(iso: string): string {
  if (!iso) return "";
  const [ano, mes, dia] = iso.slice(0, 10).split("-");
  if (!ano || !mes || !dia) return iso;
  return `${dia}/${mes}/${ano}`;
}

/** Converte DD/MM/AAAA em data ISO (AAAA-MM-DD). */
export function dataParaIso(brasileira: string): string {
  const [dia, mes, ano] = brasileira.trim().split("/");
  if (!dia || !mes || !ano) throw new Error(`Data inválida: "${brasileira}"`);
  return `${ano.padStart(4, "0")}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
}

/** Data de hoje em ISO, no fuso de São Paulo (usado como relógio padrão). */
export function hojeIso(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

/** Remove acentos e maiúsculas para comparar textos: "José " → "jose". */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
