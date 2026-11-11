import { JWT } from "google-auth-library";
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

const API = "https://sheets.googleapis.com/v4/spreadsheets";

interface CredenciaisContaServico {
  email: string;
  chavePrivada: string;
}

/**
 * Acesso real ao Google Planilhas, autenticado por uma conta de serviço.
 * A planilha precisa estar compartilhada com o e-mail da conta de serviço como editora.
 */
export class PlanilhaGoogle implements AcessoPlanilha {
  private cliente: JWT;
  private idsDasAbas: Map<string, number> | null = null;

  constructor(
    private readonly planilhaId: string,
    credenciais: CredenciaisContaServico,
  ) {
    this.cliente = new JWT({
      email: credenciais.email,
      key: credenciais.chavePrivada,
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
  }

  async listar(aba: DefinicaoAba): Promise<Registro[]> {
    const linhas = await this.lerAbaNova(aba);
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
    await this.lerAbaNova(aba); // garante a aba e confere o cabeçalho
    if (lista.length === 0) return [];
    const registros = lista.map((dados) =>
      linhaParaRegistro(aba, registroParaLinha(aba, { ...semId(dados), id: gerarId() })),
    );
    await this.requisitar(
      `/values/${this.intervalo(aba.nome, "A1")}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      "POST",
      { values: registros.map((registro) => registroParaLinha(aba, registro)) },
    );
    return registros;
  }

  async atualizar(aba: DefinicaoAba, id: string, dados: DadosRegistro): Promise<Registro> {
    const [registro] = await this.gravarAlteracoes(aba, [{ id, dados }]);
    return registro;
  }

  async atualizarVarios(
    aba: DefinicaoAba,
    alteracoes: { id: string; dados: DadosRegistro }[],
  ): Promise<void> {
    if (alteracoes.length > 0) await this.gravarAlteracoes(aba, alteracoes);
  }

  /** Relê a aba (a linha pode ter mudado de lugar por edição manual) e grava tudo numa chamada. */
  private async gravarAlteracoes(
    aba: DefinicaoAba,
    alteracoes: { id: string; dados: DadosRegistro }[],
  ): Promise<Registro[]> {
    const linhas = await this.lerAbaNova(aba);
    const ultimaColuna = letraDaColuna(aba.colunas.length);
    const novos = alteracoes.map(({ id, dados }) => {
      const indice = this.indiceDoId(aba, linhas, id);
      const registro = { ...linhaParaRegistro(aba, linhas[indice]), ...semId(dados), id };
      return { indice, linha: registroParaLinha(aba, registro) };
    });
    await this.requisitar("/values:batchUpdate", "POST", {
      valueInputOption: "RAW",
      data: novos.map(({ indice, linha }) => ({
        range: `'${aba.nome.replace(/'/g, "''")}'!A${indice + 1}:${ultimaColuna}${indice + 1}`,
        values: [linha],
      })),
    });
    return novos.map(({ linha }) => linhaParaRegistro(aba, linha));
  }

  async excluir(aba: DefinicaoAba, id: string): Promise<void> {
    const linhas = await this.lerAbaNova(aba);
    const indice = this.indiceDoId(aba, linhas, id);
    const sheetId = await this.idDaAba(aba.nome);
    await this.requisitar(":batchUpdate", "POST", {
      requests: [
        {
          deleteDimension: {
            range: { sheetId, dimension: "ROWS", startIndex: indice, endIndex: indice + 1 },
          },
        },
      ],
    });
  }

  async lerAbaBruta(nomeAba: string): Promise<string[][] | null> {
    if (!(await this.abaExiste(nomeAba))) return null;
    return this.lerValores(nomeAba);
  }

  /** Apaga uma aba inteira. Usado só pelo teste de integração para limpar a aba temporária. */
  async excluirAba(nomeAba: string): Promise<void> {
    if (!(await this.abaExiste(nomeAba))) return;
    await this.requisitar(":batchUpdate", "POST", {
      requests: [{ deleteSheet: { sheetId: await this.idDaAba(nomeAba) } }],
    });
    this.idsDasAbas = null;
  }

  // ---------- internos ----------

  private async lerAbaNova(aba: DefinicaoAba): Promise<string[][]> {
    if (!(await this.abaExiste(aba.nome))) {
      await this.criarAba(aba);
      return [[...aba.colunas]];
    }
    const linhas = await this.lerValores(aba.nome);
    if (linhas.length === 0 || linhaVazia(linhas[0])) {
      await this.escreverCabecalho(aba);
      return [[...aba.colunas]];
    }
    if (faltamColunasNoFim(aba, linhas[0])) {
      // Aba de uma versão antiga: completa o cabeçalho com as colunas novas do fim.
      await this.escreverCabecalho(aba);
      aba.colunas.forEach((coluna, i) => (linhas[0][i] = coluna));
    }
    conferirCabecalho(aba, linhas[0]);
    return linhas;
  }

  private async lerValores(nomeAba: string): Promise<string[][]> {
    const resposta = await this.requisitar<{ values?: unknown[][] }>(
      `/values/${this.intervalo(nomeAba, "A:ZZ")}?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`,
      "GET",
    );
    const valores = resposta.values ?? [];
    const largura = Math.max(0, ...valores.map((linha) => linha.length));
    return valores.map((linha) =>
      Array.from({ length: largura }, (_, i) => (linha[i] == null ? "" : String(linha[i]))),
    );
  }

  private async criarAba(aba: DefinicaoAba): Promise<void> {
    await this.requisitar(":batchUpdate", "POST", {
      requests: [{ addSheet: { properties: { title: aba.nome } } }],
    });
    this.idsDasAbas = null;
    await this.escreverCabecalho(aba);
  }

  private async escreverCabecalho(aba: DefinicaoAba): Promise<void> {
    const ultimaColuna = letraDaColuna(aba.colunas.length);
    await this.requisitar(
      `/values/${this.intervalo(aba.nome, `A1:${ultimaColuna}1`)}?valueInputOption=RAW`,
      "PUT",
      { values: [[...aba.colunas]] },
    );
  }

  private async abaExiste(nomeAba: string): Promise<boolean> {
    const ids = await this.carregarIdsDasAbas();
    if (ids.has(nomeAba)) return true;
    // A aba pode ter sido criada à mão depois do último carregamento.
    this.idsDasAbas = null;
    return (await this.carregarIdsDasAbas()).has(nomeAba);
  }

  private async idDaAba(nomeAba: string): Promise<number> {
    const id = (await this.carregarIdsDasAbas()).get(nomeAba);
    if (id === undefined) throw new Error(`Aba "${nomeAba}" não encontrada na planilha.`);
    return id;
  }

  private async carregarIdsDasAbas(): Promise<Map<string, number>> {
    if (!this.idsDasAbas) {
      const resposta = await this.requisitar<{
        sheets?: { properties: { sheetId: number; title: string } }[];
      }>("?fields=sheets.properties(sheetId,title)", "GET");
      this.idsDasAbas = new Map(
        (resposta.sheets ?? []).map((s) => [s.properties.title, s.properties.sheetId]),
      );
    }
    return this.idsDasAbas;
  }

  private indiceDoId(aba: DefinicaoAba, linhas: string[][], id: string): number {
    const indice = linhas.findIndex((linha, i) => i > 0 && linha[0] === id);
    if (indice === -1) throw new RegistroNaoEncontrado(aba.nome, id);
    return indice;
  }

  private intervalo(nomeAba: string, celulas: string): string {
    return encodeURIComponent(`'${nomeAba.replace(/'/g, "''")}'!${celulas}`);
  }

  private async requisitar<T = unknown>(
    caminho: string,
    metodo: "GET" | "POST" | "PUT",
    corpo?: unknown,
  ): Promise<T> {
    const resposta = await this.cliente.request<T>({
      url: `${API}/${this.planilhaId}${caminho}`,
      method: metodo,
      data: corpo,
    });
    return resposta.data;
  }
}

/** 1 → A, 26 → Z, 27 → AA. */
export function letraDaColuna(numero: number): string {
  let letras = "";
  let n = numero;
  while (n > 0) {
    const resto = (n - 1) % 26;
    letras = String.fromCharCode(65 + resto) + letras;
    n = Math.floor((n - 1) / 26);
  }
  return letras;
}
