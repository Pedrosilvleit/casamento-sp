// Prepara as fotos do mural do convite (pré-wedding) a partir de uma pasta de originais:
//   node scripts/fotos-convite.mjs [pasta]   (padrão: referencia/Fotos_teste)
// A ordem do mural vem de <pasta>/ordem.txt, se existir (uma foto por linha).
// Gera public/convite/fotos/NN-mini.webp (mural, lado maior 900 px) e NN.webp (ampliada, 2200 px),
// sem os dados EXIF (local, câmera…), e src/modulos/convite-fotos.ts com a lista e as proporções.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const pasta = process.argv[2] ?? "referencia/Fotos_teste";
const saida = "public/convite/fotos";
rmSync(saida, { recursive: true, force: true });
mkdirSync(saida, { recursive: true });

// Ordem: a do arquivo ordem.txt da pasta (uma foto por linha; # comenta); as que faltarem vão no fim.
const ordemArquivo = join(pasta, "ordem.txt");
const ordem = existsSync(ordemArquivo)
  ? readFileSync(ordemArquivo, "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
  : [];
const posicao = (f) => (ordem.includes(f) ? ordem.indexOf(f) : ordem.length);
const arquivos = readdirSync(pasta)
  .filter((f) => /\.(jpe?g|png|webp|heic)$/i.test(f))
  .sort((a, b) => posicao(a) - posicao(b) || a.localeCompare(b, "pt-BR", { numeric: true }));

const lista = [];
for (const [i, arquivo] of arquivos.entries()) {
  const nome = String(i + 1).padStart(2, "0");
  const base = sharp(join(pasta, arquivo)).rotate(); // respeita a orientação da câmera
  const mini = await base.clone().resize({ width: 900, height: 900, fit: "inside" }).webp({ quality: 78 }).toFile(join(saida, `${nome}-mini.webp`));
  await base.clone().resize({ width: 2200, height: 2200, fit: "inside" }).webp({ quality: 82 }).toFile(join(saida, `${nome}.webp`));
  lista.push({ nome, largura: mini.width, altura: mini.height });
  console.log(`${arquivo} -> ${nome} (${mini.width}x${mini.height})`);
}

writeFileSync(
  "src/modulos/convite-fotos.ts",
  `// Gerado por scripts/fotos-convite.mjs a partir de "${pasta}". Não editar à mão.

/** Fotos do mural do convite: /convite/fotos/NN-mini.webp (mural) e NN.webp (ampliada). */
export const FOTOS_CONVITE: { nome: string; largura: number; altura: number }[] = ${JSON.stringify(lista, null, 2)};
`,
);
console.log(`${lista.length} fotos`);
