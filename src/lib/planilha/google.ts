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

/** Faz uma chamada HTTP à API (trocável nos testes). Erros trazem `status`/`code` como no gaxios. */
export type Transporte = (url: string, metodo: "GET" | "POST" | "PUT", corpo?: unknown) => Promise<unknown>;

export interface OpcoesPlanilhaGoogle {
  /** Quanto tempo (ms) uma aba lida pode ser reaproveitada. Padrão: 5 s. */
  memoriaMs?: number;
  /** Esperas (ms) entre as novas tentativas quando o Google responde "limite excedido". */
  esperasLimite?: number[];
  transporte?: Transporte;
  /** Para os testes não esperarem de verdade. */
  dormir?: (ms: number) => Promise<void>;
}

/**
 * Acesso real ao Google Planilhas, autenticado por uma conta de serviço.
 * A planilha precisa estar compartilhada com o e-mail da conta de serviço como editora.
 *
 * O Google limita as leituras por minuto. Para gastar pouco:
 * - leituras de várias abas pedidas juntas viram uma chamada só (values:batchGet);
 * - uma aba lida há poucos segundos é reaproveitada (qualquer gravação nela apaga a memória);
 * - gravar e excluir linhas sempre releem a aba na hora, para achar a linha certa;
 * - se o Google responder "limite excedido" (429), espera e tenta de novo.
 */
export class PlanilhaGoogle implements AcessoPlanilha {
  private transporte: Transporte;
  private idsDasAbas: Map<string, number> | null = null;
  private idsCarregadosEm = 0;
  private memoria = new Map<string, { linhas: string[][]; ate: number }>();
  private emAndamento = new Map<string, Promise<string[][]>>();
  private fila: { nome: string; resolver: (l: string[][]) => void; rejeitar: (e: unknown) => void }[] = [];
  private filaAgendada = false;
  private readonly memoriaMs: number;
  private readonly esperasLimite: number[];
  private readonly dormir: (ms: number) => Promise<void>;

  constructor(
    private readonly planilhaId: string,
    credenciais: CredenciaisContaServico,
    opcoes: OpcoesPlanilhaGoogle = {},
  ) {
    this.memoriaMs = opcoes.memoriaMs ?? 5000;
    this.esperasLimite = opcoes.esperasLimite ?? [1500, 3000, 6000, 12000];
    this.dormir = opcoes.dormir ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    if (opcoes.transporte) {
      this.transporte = opcoes.transporte;
    } else {
      const cliente = new JWT({
        email: credenciais.email,
        key: credenciais.chavePrivada,
        scopes: ["https://www.googleapis.com/auth/spreadsheets"],
      });
      this.transporte = async (url, method, data) => (await cliente.request({ url, method, data })).data;
    }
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
    this.esquecer(aba.nome);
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
    const linhas = await this.lerAbaNova(aba, true);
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
    this.esquecer(aba.nome);
    return novos.map(({ linha }) => linhaParaRegistro(aba, linha));
  }

  async excluir(aba: DefinicaoAba, id: string): Promise<void> {
    const linhas = await this.lerAbaNova(aba, true);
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
    this.esquecer(aba.nome);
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
    this.esquecer(nomeAba);
  }

  // ---------- internos ----------

  /** `fresco` = ignora a memória (para gravar/excluir pela posição da linha). */
  private async lerAbaNova(aba: DefinicaoAba, fresco = false): Promise<string[][]> {
    if (!(await this.abaExiste(aba.nome))) {
      // Se outro acesso criou a aba nesse meio-tempo, segue lendo o que já está nela.
      if (await this.criarAba(aba)) return [[...aba.colunas]];
      fresco = true;
    }
    const linhas = await this.lerValores(aba.nome, fresco);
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

  /** Valores da aba (cópia: quem chama pode alterar à vontade). */
  private async lerValores(nomeAba: string, fresco = false): Promise<string[][]> {
    if (!fresco) {
      const guardada = this.memoria.get(nomeAba);
      if (guardada && guardada.ate > Date.now()) return copiar(guardada.linhas);
      const andando = this.emAndamento.get(nomeAba);
      if (andando) return copiar(await andando);
    }
    const promessa = fresco ? this.lerUma(nomeAba) : this.enfileirar(nomeAba);
    this.emAndamento.set(nomeAba, promessa);
    try {
      const linhas = await promessa;
      this.memoria.set(nomeAba, { linhas, ate: Date.now() + this.memoriaMs });
      return copiar(linhas);
    } finally {
      if (this.emAndamento.get(nomeAba) === promessa) this.emAndamento.delete(nomeAba);
    }
  }

  /** Junta as leituras pedidas ao mesmo tempo numa chamada só. */
  private enfileirar(nomeAba: string): Promise<string[][]> {
    return new Promise((resolver, rejeitar) => {
      this.fila.push({ nome: nomeAba, resolver, rejeitar });
      if (!this.filaAgendada) {
        this.filaAgendada = true;
        setTimeout(() => void this.esvaziarFila(), 0);
      }
    });
  }

  private async esvaziarFila(): Promise<void> {
    const pedidos = this.fila;
    this.fila = [];
    this.filaAgendada = false;
    const nomes = [...new Set(pedidos.map((p) => p.nome))];
    try {
      const resultado = nomes.length === 1 ? [await this.lerUma(nomes[0])] : await this.lerVarias(nomes);
      const porNome = new Map(nomes.map((n, i) => [n, resultado[i]]));
      for (const p of pedidos) p.resolver(porNome.get(p.nome)!);
    } catch (erro) {
      for (const p of pedidos) p.rejeitar(erro);
    }
  }

  private async lerUma(nomeAba: string): Promise<string[][]> {
    const resposta = await this.requisitar<{ values?: unknown[][] }>(
      `/values/${this.intervalo(nomeAba, "A:ZZ")}?${OPCOES_LEITURA}`,
      "GET",
    );
    return normalizar(resposta.values);
  }

  private async lerVarias(nomes: string[]): Promise<string[][][]> {
    const faixas = nomes.map((n) => `ranges=${this.intervalo(n, "A:ZZ")}`).join("&");
    const resposta = await this.requisitar<{ valueRanges?: { values?: unknown[][] }[] }>(
      `/values:batchGet?${faixas}&${OPCOES_LEITURA}`,
      "GET",
    );
    return nomes.map((_, i) => normalizar(resposta.valueRanges?.[i]?.values));
  }

  private esquecer(nomeAba: string): void {
    this.memoria.delete(nomeAba);
  }

  private criandoAbas = new Map<string, Promise<boolean>>();

  /**
   * Cria a aba com o cabeçalho. Devolve `false` se ela já existia: criada por outro acesso
   * ao mesmo tempo (outra requisição, o Preview e o computador na mesma planilha) ou
   * depois da última vez que a lista de abas foi lida.
   */
  private criarAba(aba: DefinicaoAba): Promise<boolean> {
    const andando = this.criandoAbas.get(aba.nome);
    if (andando) return andando.then(() => false);
    const promessa = (async () => {
      try {
        await this.requisitar(":batchUpdate", "POST", {
          requests: [{ addSheet: { properties: { title: aba.nome } } }],
        });
      } catch (erro) {
        if (!/already exists/i.test(erro instanceof Error ? erro.message : String(erro))) throw erro;
        // Só vale se a aba com esse nome exato existe (e não outra que muda só nas maiúsculas).
        this.idsDasAbas = null;
        if (!(await this.carregarIdsDasAbas()).has(aba.nome)) throw erro;
        return false;
      }
      this.idsDasAbas = null;
      await this.escreverCabecalho(aba);
      return true;
    })();
    this.criandoAbas.set(aba.nome, promessa);
    return promessa.finally(() => this.criandoAbas.delete(aba.nome));
  }

  private async escreverCabecalho(aba: DefinicaoAba): Promise<void> {
    const ultimaColuna = letraDaColuna(aba.colunas.length);
    await this.requisitar(
      `/values/${this.intervalo(aba.nome, `A1:${ultimaColuna}1`)}?valueInputOption=RAW`,
      "PUT",
      { values: [[...aba.colunas]] },
    );
    this.esquecer(aba.nome);
  }

  private async abaExiste(nomeAba: string): Promise<boolean> {
    const ids = await this.carregarIdsDasAbas();
    if (ids.has(nomeAba)) return true;
    // A aba pode ter sido criada à mão depois: recarrega a lista, mas no máximo a cada 30 s.
    if (Date.now() - this.idsCarregadosEm < 30_000) return false;
    this.idsDasAbas = null;
    return (await this.carregarIdsDasAbas()).has(nomeAba);
  }

  private async idDaAba(nomeAba: string): Promise<number> {
    const id = (await this.carregarIdsDasAbas()).get(nomeAba);
    if (id === undefined) throw new Error(`Aba "${nomeAba}" não encontrada na planilha.`);
    return id;
  }

  private carregandoIds: Promise<Map<string, number>> | null = null;

  /** Lista de abas (nome → id). Pedidos simultâneos dividem a mesma chamada. */
  private async carregarIdsDasAbas(): Promise<Map<string, number>> {
    if (this.idsDasAbas) return this.idsDasAbas;
    this.carregandoIds ??= (async () => {
      try {
        const resposta = await this.requisitar<{
          sheets?: { properties: { sheetId: number; title: string } }[];
        }>("?fields=sheets.properties(sheetId,title)", "GET");
        const ids = new Map((resposta.sheets ?? []).map((s) => [s.properties.title, s.properties.sheetId]));
        this.idsDasAbas = ids;
        this.idsCarregadosEm = Date.now();
        return ids;
      } finally {
        this.carregandoIds = null;
      }
    })();
    return this.carregandoIds;
  }

  private indiceDoId(aba: DefinicaoAba, linhas: string[][], id: string): number {
    const indice = linhas.findIndex((linha, i) => i > 0 && linha[0] === id);
    if (indice === -1) throw new RegistroNaoEncontrado(aba.nome, id);
    return indice;
  }

  private intervalo(nomeAba: string, celulas: string): string {
    return encodeURIComponent(`'${nomeAba.replace(/'/g, "''")}'!${celulas}`);
  }

  /** Chama a API. Se o Google responder "limite excedido" (429) ou "indisponível" (503), espera e tenta de novo. */
  private async requisitar<T = unknown>(
    caminho: string,
    metodo: "GET" | "POST" | "PUT",
    corpo?: unknown,
  ): Promise<T> {
    for (let tentativa = 0; ; tentativa++) {
      try {
        return (await this.transporte(`${API}/${this.planilhaId}${caminho}`, metodo, corpo)) as T;
      } catch (erro) {
        const e = erro as { status?: number; code?: number | string; response?: { status?: number } };
        const status = Number(e.response?.status ?? e.status ?? e.code);
        const espera = this.esperasLimite[tentativa];
        if ((status === 429 || status === 503) && espera !== undefined) {
          await this.dormir(espera);
          continue;
        }
        throw erro;
      }
    }
  }
}

const OPCOES_LEITURA = "valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING";

/** Linhas do Google viram texto, todas com a mesma largura. */
function normalizar(valores: unknown[][] | undefined): string[][] {
  const linhas = valores ?? [];
  const largura = Math.max(0, ...linhas.map((linha) => linha.length));
  return linhas.map((linha) => Array.from({ length: largura }, (_, i) => (linha[i] == null ? "" : String(linha[i]))));
}

const copiar = (linhas: string[][]) => linhas.map((linha) => [...linha]);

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
