/*
 * Mural de fotos do convite montado em grade, sem buracos:
 * - foto deitada: 1 espaço;
 * - foto em pé: 1 coluna × 2 linhas;
 * - destaque (as mais panorâmicas, quando precisa fechar a conta): 2 × 2.
 * O total de espaços fica múltiplo de 4, então fecha um retângulo com 2 colunas (celular) e com 4
 * (computador). As posições são calculadas aqui, para as duas larguras, e conferidas nos testes.
 */

export type Forma = "deitada" | "em-pe" | "destaque";

export interface FotoBase {
  nome: string;
  largura: number;
  altura: number;
}

export interface Posicao {
  coluna: number;
  linha: number;
  largura: number;
  altura: number;
}

export interface PecaMural<F extends FotoBase = FotoBase> {
  foto: F;
  forma: Forma;
  /** Posição com 2 colunas (celular) e com 4 colunas (computador). Linhas e colunas começam em 1. */
  em2: Posicao;
  em4: Posicao;
}

const tamanho: Record<Forma, { largura: number; altura: number }> = {
  deitada: { largura: 1, altura: 1 },
  "em-pe": { largura: 1, altura: 2 },
  destaque: { largura: 2, altura: 2 },
};

/**
 * Escolhe a forma de cada foto: em pé ou deitada e, se a conta não fechar em múltiplo de 4,
 * `destaques` das deitadas mais panorâmicas viram destaque (cada um soma 3 espaços).
 */
export function formasDasFotos<F extends FotoBase>(fotos: F[], destaques?: number): { foto: F; forma: Forma }[] {
  const pecas = fotos.map((foto) => ({ foto, forma: (foto.altura > foto.largura ? "em-pe" : "deitada") as Forma }));
  const espacos = pecas.reduce((s, p) => s + (p.forma === "em-pe" ? 2 : 1), 0);
  const falta = (4 - (espacos % 4)) % 4;
  let quantos = destaques ?? (3 * falta) % 4;
  const deitadasMaisLargas = pecas
    .filter((p) => p.forma === "deitada")
    .sort((a, b) => b.foto.largura / b.foto.altura - a.foto.largura / a.foto.altura);
  for (const p of deitadasMaisLargas) {
    if (quantos === 0) break;
    p.forma = "destaque";
    quantos--;
  }
  return pecas;
}

/**
 * Encaixa as peças na grade: preenche sempre o primeiro espaço vazio (linha a linha), tentando
 * primeiro a próxima peça da fila (mantém a ordem das fotos) e, se a grade travar mais à frente,
 * volta atrás e tenta outra forma ali. Devolve as posições na ordem das peças recebidas, ou null
 * se não houver encaixe sem buraco.
 */
export function encaixar(formas: Forma[], colunas: number): Posicao[] | null {
  const total = formas.reduce((s, f) => s + tamanho[f].largura * tamanho[f].altura, 0);
  const linhas = Math.ceil(total / colunas);
  const ocupado: boolean[] = Array(linhas * colunas).fill(false);
  const cabe = (l: number, c: number, f: Forma) => {
    const { largura, altura } = tamanho[f];
    if (c + largura > colunas || l + altura > linhas) return false;
    for (let dl = 0; dl < altura; dl++) for (let dc = 0; dc < largura; dc++) if (ocupado[(l + dl) * colunas + c + dc]) return false;
    return true;
  };
  const marcar = (l: number, c: number, f: Forma, v: boolean) => {
    const { largura, altura } = tamanho[f];
    for (let dl = 0; dl < altura; dl++) for (let dc = 0; dc < largura; dc++) ocupado[(l + dl) * colunas + c + dc] = v;
  };

  const restantes = [...formas.keys()];
  const posicoes: (Posicao | null)[] = formas.map(() => null);
  let tentativas = 0;

  const resolver = (de: number): boolean => {
    let celula = de;
    while (celula < ocupado.length && ocupado[celula]) celula++;
    if (celula === ocupado.length) return restantes.length === 0;
    if (++tentativas > 200_000) return false;
    const l = Math.floor(celula / colunas);
    const c = celula % colunas;
    const tentadas = new Set<Forma>();
    for (let k = 0; k < restantes.length; k++) {
      const i = restantes[k];
      const f = formas[i];
      if (tentadas.has(f) || !cabe(l, c, f)) continue; // a mesma forma já falhou aqui
      tentadas.add(f);
      restantes.splice(k, 1);
      marcar(l, c, f, true);
      posicoes[i] = { coluna: c + 1, linha: l + 1, ...tamanho[f] };
      if (resolver(celula + 1)) return true;
      posicoes[i] = null;
      marcar(l, c, f, false);
      restantes.splice(k, 0, i);
    }
    return false;
  };

  return resolver(0) ? (posicoes as Posicao[]) : null;
}

/**
 * Monta o mural sem buracos: os destaques abrem o mural; depois, as fotos na ordem em que vieram.
 * Se a primeira escolha de destaques não fechar a grade, tenta com mais 4, 8… destaques.
 * `null`: com essas fotos não dá para fechar a grade (o componente usa colunas soltas).
 */
export function montarMural<F extends FotoBase>(fotos: F[]): PecaMural<F>[] | null {
  const deitadas = fotos.filter((f) => f.altura <= f.largura).length;
  const base = formasDasFotos(fotos).filter((p) => p.forma === "destaque").length;
  for (let destaques = base; destaques <= deitadas; destaques += 4) {
    const pecas = formasDasFotos(fotos, destaques);
    const ordem = [...pecas.filter((p) => p.forma === "destaque"), ...pecas.filter((p) => p.forma !== "destaque")];
    const em2 = encaixar(ordem.map((p) => p.forma), 2);
    const em4 = encaixar(ordem.map((p) => p.forma), 4);
    if (em2 && em4) return ordem.map((p, i) => ({ ...p, em2: em2[i], em4: em4[i] }));
  }
  return null;
}

/** Quantas linhas o mural ocupa com essa quantidade de colunas (para conferir buracos). */
export function linhasDoMural(pecas: PecaMural[], colunas: 2 | 4): number {
  return Math.max(0, ...pecas.map((p) => (colunas === 2 ? p.em2 : p.em4)).map((p) => p.linha + p.altura - 1));
}
