import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import { adicionarConvidado, listarConvidados, type DadosConvidado } from "./convidados";
import { abrirConvite, buscarNoConvite, MAXIMO_RESULTADOS, nomeCombina, responderConvite } from "./convite";
import { adicionarFamilia } from "./familias";

const pessoa = (nome: string, extra: Partial<DadosConvidado> = {}): DadosConvidado => ({
  nome,
  tipo: "adulto",
  ate10Anos: false,
  familiaId: "",
  observacao: "",
  ...extra,
});

async function montar() {
  const planilha = new PlanilhaEmMemoria();
  const souza = await adicionarFamilia(planilha, { nome: "Família Souza", lado: "sophia", observacao: "" });
  const ana = await adicionarConvidado(planilha, pessoa("Ana Clara de Souza", { familiaId: souza.id }));
  const bruno = await adicionarConvidado(planilha, pessoa("Bruno Souza", { familiaId: souza.id }));
  const lia = await adicionarConvidado(planilha, {
    ...pessoa("Lia Souza", { familiaId: souza.id }),
    tipo: "crianca",
    ate10Anos: true,
  });
  const jose = await adicionarConvidado(planilha, pessoa("José Antônio"));
  await adicionarConvidado(planilha, pessoa("", { reservado: true, familiaId: souza.id }));
  await adicionarConvidado(planilha, pessoa("Fotógrafo Souza", { fornecedor: true }));
  return { planilha, ana, bruno, lia, jose };
}

describe("busca do convite", () => {
  it("ignora acentos e maiúsculas e aceita começo de cada palavra", () => {
    expect(nomeCombina("José Antônio", "jose ant")).toBe(true);
    expect(nomeCombina("Ana Clara de Souza", "ANA SOU")).toBe(true);
    expect(nomeCombina("Ana Clara de Souza", "ana pereira")).toBe(false);
    expect(nomeCombina("Ana Clara de Souza", "lara")).toBe(false);
  });

  it("pede ao menos 3 letras", async () => {
    const { planilha } = await montar();
    expect(await buscarNoConvite(planilha, " a n ")).toEqual({ tipo: "curta" });
  });

  it("o nome de um traz a família inteira, com ele primeiro", async () => {
    const { planilha, bruno } = await montar();
    expect(await buscarNoConvite(planilha, "bruno")).toEqual({
      tipo: "achou",
      convites: [{ id: bruno.id, familia: "Família Souza", nomes: ["Bruno Souza", "Ana Clara de Souza", "Lia Souza"] }],
    });
  });

  it("vários da mesma família viram um convite só; sem reservados nem fornecedores", async () => {
    const { planilha, ana } = await montar();
    const r = await buscarNoConvite(planilha, "souza");
    expect(r).toEqual({
      tipo: "achou",
      convites: [{ id: ana.id, familia: "Família Souza", nomes: ["Ana Clara de Souza", "Bruno Souza", "Lia Souza"] }],
    });
    expect(await buscarNoConvite(planilha, "reservado")).toEqual({ tipo: "nenhum" });
  });

  it("quem não tem família vem sozinho", async () => {
    const { planilha, jose } = await montar();
    expect(await buscarNoConvite(planilha, "jose")).toEqual({
      tipo: "achou",
      convites: [{ id: jose.id, familia: "", nomes: ["José Antônio"] }],
    });
  });

  it("com muitos nomes, pede o sobrenome em vez de mostrar a lista", async () => {
    const planilha = new PlanilhaEmMemoria();
    for (let i = 0; i <= MAXIMO_RESULTADOS; i++) await adicionarConvidado(planilha, pessoa(`Maria ${i}`));
    expect(await buscarNoConvite(planilha, "maria")).toEqual({ tipo: "muitos" });
  });
});

describe("abrir o convite", () => {
  it("traz quem buscou primeiro e a família depois, sem a vaga reservada", async () => {
    const { planilha, bruno } = await montar();
    const grupo = await abrirConvite(planilha, bruno.id);
    expect(grupo?.familia).toBe("Família Souza");
    expect(grupo?.membros.map((m) => m.nome)).toEqual(["Bruno Souza", "Ana Clara de Souza", "Lia Souza"]);
  });

  it("convidado sem família vem sozinho; id desconhecido devolve null", async () => {
    const { planilha, jose } = await montar();
    expect((await abrirConvite(planilha, jose.id))?.membros).toHaveLength(1);
    expect(await abrirConvite(planilha, "nao-existe")).toBeNull();
  });
});

describe("responder o convite", () => {
  it("grava a presença de cada um com a data de hoje", async () => {
    const { planilha, ana, bruno, lia } = await montar();
    const r = await responderConvite(
      planilha,
      ana.id,
      { [ana.id]: "confirmado", [bruno.id]: "nao_vai", [lia.id]: "confirmado" },
      "2026-11-21",
    );
    expect(r).toEqual({ vao: 2, naoVao: 1, quem: "Ana Clara de Souza" });
    const lista = await listarConvidados(planilha);
    expect(lista.find((c) => c.id === bruno.id)).toMatchObject({ presenca: "nao_vai", dataResposta: "2026-11-21" });
    expect(lista.find((c) => c.id === lia.id)).toMatchObject({ presenca: "confirmado" });
  });

  it("recusa resposta incompleta ou com gente de fora do convite", async () => {
    const { planilha, ana, bruno, lia, jose } = await montar();
    await expect(responderConvite(planilha, ana.id, { [ana.id]: "confirmado" }, "2026-11-21")).rejects.toThrow(
      "Falta responder por 2 pessoas.",
    );
    await expect(
      responderConvite(
        planilha,
        ana.id,
        { [ana.id]: "confirmado", [bruno.id]: "confirmado", [lia.id]: "confirmado", [jose.id]: "confirmado" },
        "2026-11-21",
      ),
    ).rejects.toThrow("não é deste convite");
    expect((await listarConvidados(planilha)).every((c) => c.presenca === "pendente")).toBe(true);
  });
});
