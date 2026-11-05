/**
 * Acesso à planilha: o único ponto do sistema que conversa com o Google Planilhas.
 *
 * Cada aba nova tem o cabeçalho na linha 1 e a coluna `id` primeiro.
 * Todos os valores trafegam como texto; cada módulo converte o que precisa.
 */

/** Definição de uma aba nova: nome e colunas (a primeira é sempre `id`). */
export interface DefinicaoAba {
  nome: string;
  colunas: readonly string[];
}

/** Uma linha de uma aba nova, com os campos indexados pelo cabeçalho. */
export type Registro = { id: string } & Record<string, string>;

/** Dados de uma linha sem o `id` (o sistema gera o `id` ao adicionar). */
export type DadosRegistro = Record<string, string>;

export interface AcessoPlanilha {
  /** Lista os registros de uma aba nova; cria a aba com o cabeçalho se ela não existir. */
  listar(aba: DefinicaoAba): Promise<Registro[]>;

  /** Adiciona um registro ao fim da aba, gerando um `id` único. Devolve o registro gravado. */
  adicionar(aba: DefinicaoAba, dados: DadosRegistro): Promise<Registro>;

  /** Adiciona vários registros de uma vez (uma única chamada ao Google). */
  adicionarVarios(aba: DefinicaoAba, lista: DadosRegistro[]): Promise<Registro[]>;

  /** Atualiza os campos informados do registro com esse `id`. Devolve o registro completo. */
  atualizar(aba: DefinicaoAba, id: string, dados: DadosRegistro): Promise<Registro>;

  /** Atualiza vários registros de uma vez (uma leitura + uma gravação). */
  atualizarVarios(
    aba: DefinicaoAba,
    alteracoes: { id: string; dados: DadosRegistro }[],
  ): Promise<void>;

  /** Exclui a linha do registro com esse `id`. */
  excluir(aba: DefinicaoAba, id: string): Promise<void>;

  /**
   * Lê o conteúdo bruto de uma aba qualquer (inclusive as antigas, sem cabeçalho padrão).
   * Devolve uma matriz de linhas × colunas, começando em A1; células vazias viram "".
   * Devolve `null` se a aba não existir.
   */
  lerAbaBruta(nomeAba: string): Promise<string[][] | null>;
}

export class RegistroNaoEncontrado extends Error {
  constructor(aba: string, id: string) {
    super(`Registro "${id}" não encontrado na aba "${aba}".`);
    this.name = "RegistroNaoEncontrado";
  }
}

export class CabecalhoDivergente extends Error {
  constructor(aba: string, esperado: readonly string[], encontrado: string[]) {
    super(
      `O cabeçalho da aba "${aba}" foi alterado. Esperado: ${esperado.join(", ")}. ` +
        `Encontrado: ${encontrado.join(", ")}.`,
    );
    this.name = "CabecalhoDivergente";
  }
}
