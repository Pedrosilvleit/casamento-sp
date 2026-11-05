import {
  conferirCabecalho,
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
    const linhas = this.garantirAba(aba);
    const registro = linhaParaRegistro(
      aba,
      registroParaLinha(aba, { ...semId(dados), id: gerarId() }),
    );
    linhas.push(registroParaLinha(aba, registro));
    return registro;
  }

  async atualizar(aba: DefinicaoAba, id: string, dados: DadosRegistro): Promise<Registro> {
    const linhas = this.garantirAba(aba);
    const indice = this.indiceDoId(aba, linhas, id);
    const atual = linhaParaRegistro(aba, linhas[indice]);
    const novo = { ...atual, ...semId(dados), id } as Registro;
    linhas[indice] = registroParaLinha(aba, novo);
    return linhaParaRegistro(aba, linhas[indice]);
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
    if (!linhas || linhas.length === 0) {
      linhas = [[...aba.colunas]];
      this.abas.set(aba.nome, linhas);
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
