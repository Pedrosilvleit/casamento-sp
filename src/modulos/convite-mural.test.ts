import { describe, expect, it } from "vitest";
import { FOTOS_CONVITE } from "./convite-fotos";
import { formasDasFotos, linhasDoMural, montarMural, type FotoBase, type PecaMural } from "./convite-mural";

const deitada = (nome: string): FotoBase => ({ nome, largura: 900, altura: 600 });
const emPe = (nome: string): FotoBase => ({ nome, largura: 600, altura: 900 });

/** Confere que as peças cobrem a grade inteira, sem sobrepor e sem buraco. */
function semBuracos(pecas: PecaMural[], colunas: 2 | 4) {
  const linhas = linhasDoMural(pecas, colunas);
  const vistos = new Map<string, string>();
  for (const p of pecas) {
    const pos = colunas === 2 ? p.em2 : p.em4;
    expect(pos.coluna + pos.largura - 1).toBeLessThanOrEqual(colunas);
    for (let l = pos.linha; l < pos.linha + pos.altura; l++)
      for (let c = pos.coluna; c < pos.coluna + pos.largura; c++) {
        const chave = `${l},${c}`;
        expect(vistos.has(chave), `sobreposição em ${chave}`).toBe(false);
        vistos.set(chave, p.foto.nome);
      }
  }
  expect(vistos.size).toBe(linhas * colunas);
}

describe("mural de fotos", () => {
  it("as fotos do convite fecham a grade com 2 e com 4 colunas", () => {
    const pecas = montarMural(FOTOS_CONVITE)!;
    expect(pecas).toHaveLength(FOTOS_CONVITE.length);
    semBuracos(pecas, 2);
    semBuracos(pecas, 4);
  });

  it("escolhe destaques (as mais panorâmicas) só para fechar a conta em múltiplo de 4", () => {
    const fotos = [emPe("a"), deitada("b"), { nome: "c", largura: 1000, altura: 500 }];
    const formas = formasDasFotos(fotos);
    // 2 + 1 + 1 = 4: já fecha, sem destaque
    expect(formas.map((f) => f.forma)).toEqual(["em-pe", "deitada", "deitada"]);
    const mais = formasDasFotos([...fotos, deitada("d")]);
    // 5 espaços: um destaque (+3) fecha em 8, e é a foto mais larga
    expect(mais.find((f) => f.forma === "destaque")?.foto.nome).toBe("c");
  });

  it("fecha a grade em várias combinações de fotos (a partir de 6 deitadas)", () => {
    for (let emPeQtd = 0; emPeQtd <= 12; emPeQtd++)
      for (let deitadasQtd = 6; deitadasQtd <= 14; deitadasQtd++) {
        const fotos = [
          ...Array.from({ length: emPeQtd }, (_, i) => emPe(`p${i}`)),
          ...Array.from({ length: deitadasQtd }, (_, i) => deitada(`d${i}`)),
        ];
        const pecas = montarMural(fotos);
        expect(pecas, `${emPeQtd} em pé e ${deitadasQtd} deitadas`).not.toBeNull();
        semBuracos(pecas!, 2);
        semBuracos(pecas!, 4);
      }
  });
});

it("sem encaixe possível, devolve null (o mural usa colunas soltas)", () => {
  // 3 deitadas viram 3 destaques 2×2: não fecham 4 colunas × 3 linhas.
  expect(montarMural([deitada("a"), deitada("b"), deitada("c")])).toBeNull();
});
