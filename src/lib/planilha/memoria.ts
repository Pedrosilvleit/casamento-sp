import {
  conferirCabecalho,
  faltamColunasNoFim,
  gerarId,
  linhaParaRegistro,
  linhaVazia,
  registroParaLinha,
  semId,
} from "./comum";
import {
  RegistroNaoEncontrado,
  type AcessoPlanilha,
  type DadosRegistro,
  type DefinicaoAba,
  type Registro,
} from "./tipos";

/**
 * Planilha falsa em memória, usada nos testes e no desenvolvimento sem credenciais.
 * Guarda cada aba como uma matriz de texto, igual ao que o Google devolve.
 */
export class PlanilhaEmMemoria implements AcessoPlanilha {
  private abas = new Map<string, string[][]>();

  /** Permite começar com abas prontas (ex.: reprodução das abas antigas). */
  constructor(abasIniciais: Record<string, string[][]> = {}) {
    for (const [nome, linhas] of Object.entries(abasIniciais)) {
      this.abas.set(nome, linhas.map((linha) => [...linha]));
    }
  }

  /** Cópia do conteúdo bruto de todas as abas, para os testes conferirem o estado. */
  instantaneo(): Record<string, string[][]> {
    return Object.fromEntries(
      [...this.abas].map(([nome, linhas]) => [nome, linhas.map((l) => [...l])]),
    );
  }

  async listar(aba: DefinicaoAba): Promise<Registro[]> {
    const linhas = this.garantirAba(aba);
    return linhas
      .slice(1)
      .filter((linha) => !linhaVazia(linha))
      .map((linha) => linhaParaRegistro(aba, linha));
  }

  async adicionar(aba: DefinicaoAba, dados: DadosRegistro): Promise<Registro> {
    const [registro] = await this.adicionarVarios(aba, [dados]);
    return registro;
  }

  async adicionarVarios(aba: DefinicaoAba, lista: DadosRegistro[]): Promise<Registro[]> {
    const linhas = this.garantirAba(aba);
    return lista.map((dados) => {
      const registro = linhaParaRegistro(
        aba,
        registroParaLinha(aba, { ...semId(dados), id: gerarId() }),
      );
      linhas.push(registroParaLinha(aba, registro));
      return registro;
    });
  }

  async atualizar(aba: DefinicaoAba, id: string, dados: DadosRegistro): Promise<Registro> {
    await this.atualizarVarios(aba, [{ id, dados }]);
    const linhas = this.garantirAba(aba);
    return linhaParaRegistro(aba, linhas[this.indiceDoId(aba, linhas, id)]);
  }

  async atualizarVarios(
    aba: DefinicaoAba,
    alteracoes: { id: string; dados: DadosRegistro }[],
  ): Promise<void> {
    const linhas = this.garantirAba(aba);
    // Confere todos os ids antes de gravar qualquer coisa.
    const indices = alteracoes.map(({ id }) => this.indiceDoId(aba, linhas, id));
    alteracoes.forEach(({ id, dados }, i) => {
      const atual = linhaParaRegistro(aba, linhas[indices[i]]);
      linhas[indices[i]] = registroParaLinha(aba, { ...atual, ...semId(dados), id });
    });
  }

  async excluir(aba: DefinicaoAba, id: string): Promise<void> {
    const linhas = this.garantirAba(aba);
    linhas.splice(this.indiceDoId(aba, linhas, id), 1);
  }

  async lerAbaBruta(nomeAba: string): Promise<string[][] | null> {
    const linhas = this.abas.get(nomeAba);
    return linhas ? linhas.map((linha) => [...linha]) : null;
  }

  private garantirAba(aba: DefinicaoAba): string[][] {
    let linhas = this.abas.get(aba.nome);
    if (!linhas) {
      // Igual ao Google: nomes de aba não podem repetir, nem mudando só maiúsculas/minúsculas.
      const parecida = [...this.abas.keys()].find((n) => n.toLowerCase() === aba.nome.toLowerCase());
      if (parecida) {
        throw new Error(
          `Invalid requests[0].addSheet: A sheet with the name "${aba.nome}" already exists. Please enter another name.`,
        );
      }
    }
    if (!linhas || linhas.length === 0) {
      linhas = [[...aba.colunas]];
      this.abas.set(aba.nome, linhas);
    }
    if (faltamColunasNoFim(aba, linhas[0])) {
      aba.colunas.forEach((coluna, i) => (linhas[0][i] = coluna));
    }
    conferirCabecalho(aba, linhas[0]);
    return linhas;
  }

  private indiceDoId(aba: DefinicaoAba, linhas: string[][], id: string): number {
    const indice = linhas.findIndex((linha, i) => i > 0 && linha[0] === id);
    if (indice === -1) throw new RegistroNaoEncontrado(aba.nome, id);
    return indice;
  }
}
