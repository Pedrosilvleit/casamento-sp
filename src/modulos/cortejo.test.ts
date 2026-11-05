import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import {
  adicionarPar,
  editarPar,
  excluirPar,
  listarBlocos,
  listarPares,
  moverPar,
  type DadosPar,
} from "./cortejo";

const par = (bloco: string, pessoa1: string, pessoa2 = "", observacao = ""): DadosPar => ({
  bloco,
  pessoa1,
  pessoa2,
  observacao,
});

async function cortejoExemplo() {
  const planilha = new PlanilhaEmMemoria();
  await adicionarPar(planilha, par("Pais", "Eli", "Noivo"));
  await adicionarPar(planilha, par("Pais", "Junior", "Ju"));
  await adicionarPar(planilha, par("Avós", "Lamirte", "João", "(dourado)"));
  await adicionarPar(planilha, par("Padrinhos", "Giely", "Marcus"));
  await adicionarPar(planilha, par("Padrinhos", "Re", "Vini"));
  await adicionarPar(planilha, par("Padrinhos", "Beatriz", "Pedro B"));
  return planilha;
}

const nomes = async (planilha: PlanilhaEmMemoria) =>
  (await listarBlocos(planilha)).map((b) => `${b.nome}: ${b.pares.map((p) => p.pessoa1).join(", ")}`);

describe("cortejo", () => {
  it("agrupa por bloco na ordem de entrada, com ordem global 1, 2, 3…", async () => {
    const planilha = await cortejoExemplo();
    expect(await nomes(planilha)).toEqual([
      "Pais: Eli, Junior",
      "Avós: Lamirte",
      "Padrinhos: Giely, Re, Beatriz",
    ]);
    expect((await listarPares(planilha)).map((p) => p.ordem)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("um par novo entra no fim do bloco escolhido", async () => {
    const planilha = await cortejoExemplo();
    await adicionarPar(planilha, par("Avós", "Lucia", "Mario", "João Pedro"));
    expect(await nomes(planilha)).toEqual([
      "Pais: Eli, Junior",
      "Avós: Lamirte, Lucia",
      "Padrinhos: Giely, Re, Beatriz",
    ]);
    expect((await listarPares(planilha)).map((p) => p.ordem)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("um bloco novo vai para o fim do cortejo; par com uma só pessoa é permitido", async () => {
    const planilha = await cortejoExemplo();
    const gigi = await adicionarPar(planilha, par("Daminha", "Gigi", "", "pétalas"));
    expect(gigi).toMatchObject({ pessoa1: "Gigi", pessoa2: "", observacao: "pétalas", ordem: 7 });
    expect((await nomes(planilha)).at(-1)).toBe("Daminha: Gigi");
  });

  it("setas trocam o par com o vizinho do mesmo bloco", async () => {
    const planilha = await cortejoExemplo();
    const re = (await listarPares(planilha)).find((p) => p.pessoa1 === "Re")!;

    await moverPar(planilha, re.id, "cima");
    expect((await nomes(planilha))[2]).toBe("Padrinhos: Re, Giely, Beatriz");

    await moverPar(planilha, re.id, "baixo");
    await moverPar(planilha, re.id, "baixo");
    expect((await nomes(planilha))[2]).toBe("Padrinhos: Giely, Beatriz, Re");
  });

  it("nos limites do bloco as setas não fazem nada", async () => {
    const planilha = await cortejoExemplo();
    const pares = await listarPares(planilha);
    const eli = pares.find((p) => p.pessoa1 === "Eli")!;
    const junior = pares.find((p) => p.pessoa1 === "Junior")!;
    const lamirte = pares.find((p) => p.pessoa1 === "Lamirte")!;

    await moverPar(planilha, eli.id, "cima");
    await moverPar(planilha, junior.id, "baixo"); // não pula para o bloco Avós
    await moverPar(planilha, lamirte.id, "cima");

    expect(await nomes(planilha)).toEqual([
      "Pais: Eli, Junior",
      "Avós: Lamirte",
      "Padrinhos: Giely, Re, Beatriz",
    ]);
  });

  it("editar mantém a posição; trocar de bloco leva o par para o fim do novo bloco", async () => {
    const planilha = await cortejoExemplo();
    const giely = (await listarPares(planilha)).find((p) => p.pessoa1 === "Giely")!;

    await editarPar(planilha, giely.id, par("Padrinhos", "Giely", "Marcus", "lado esquerdo"));
    expect((await nomes(planilha))[2]).toBe("Padrinhos: Giely, Re, Beatriz");

    await editarPar(planilha, giely.id, par("Avós", "Giely", "Marcus"));
    expect(await nomes(planilha)).toEqual([
      "Pais: Eli, Junior",
      "Avós: Lamirte, Giely",
      "Padrinhos: Re, Beatriz",
    ]);
  });

  it("exclui pares e um bloco vazio some", async () => {
    const planilha = await cortejoExemplo();
    const lamirte = (await listarPares(planilha)).find((p) => p.pessoa1 === "Lamirte")!;
    await excluirPar(planilha, lamirte.id);
    expect(await nomes(planilha)).toEqual(["Pais: Eli, Junior", "Padrinhos: Giely, Re, Beatriz"]);
  });

  it("exige bloco e a primeira pessoa", async () => {
    const planilha = new PlanilhaEmMemoria();
    await expect(adicionarPar(planilha, par("", "Ana"))).rejects.toThrow("bloco");
    await expect(adicionarPar(planilha, par("Padrinhos", " "))).rejects.toThrow("primeira pessoa");
  });
});
