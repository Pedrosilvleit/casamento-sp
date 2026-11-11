import {
  CabecalhoDivergente,
  type DadosRegistro,
  type DefinicaoAba,
  type Registro,
} from "./tipos";

/** Gera um `id` curto e único (12 caracteres hexadecimais). */
export function gerarId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}

/**
 * Confere se o cabeçalho da planilha tem todas as colunas esperadas.
 * Colunas extras no fim são aceitas; colunas faltando ou fora de ordem não.
 */
export function conferirCabecalho(aba: DefinicaoAba, cabecalho: string[]): void {
  const ok = aba.colunas.every((coluna, i) => (cabecalho[i] ?? "").trim() === coluna);
  if (!ok) throw new CabecalhoDivergente(aba.nome, aba.colunas, cabecalho);
}

/**
 * A aba é de uma versão antiga do sistema: o cabeçalho tem as primeiras colunas esperadas,
 * na ordem, e as células onde ficariam as colunas novas do fim estão vazias. Nesse caso
 * o cabeçalho pode ser completado sem mexer em nenhum dado.
 */
export function faltamColunasNoFim(aba: DefinicaoAba, cabecalho: string[]): boolean {
  const iguais = aba.colunas.findIndex((coluna, i) => (cabecalho[i] ?? "").trim() !== coluna);
  if (iguais <= 0) return false; // -1: está completo; 0: nem o começo bate
  return aba.colunas.slice(iguais).every((_, j) => (cabecalho[iguais + j] ?? "").trim() === "");
}

/** Converte uma linha bruta em registro, usando as colunas da definição. */
export function linhaParaRegistro(aba: DefinicaoAba, linha: string[]): Registro {
  const registro: Record<string, string> = {};
  aba.colunas.forEach((coluna, i) => {
    registro[coluna] = linha[i] ?? "";
  });
  return registro as Registro;
}

/** Converte um registro em linha bruta, na ordem das colunas da definição. */
export function registroParaLinha(aba: DefinicaoAba, registro: DadosRegistro): string[] {
  return aba.colunas.map((coluna) => registro[coluna] ?? "");
}

/** Uma linha conta como vazia se todas as células estiverem em branco. */
export function linhaVazia(linha: string[]): boolean {
  return linha.every((celula) => celula.trim() === "");
}

/** Remove `id` dos dados recebidos: o `id` nunca é alterado por quem chama. */
export function semId(dados: DadosRegistro): DadosRegistro {
  const { id: _ignorado, ...resto } = dados;
  return resto;
}
