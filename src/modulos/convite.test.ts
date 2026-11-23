import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import { adicionarConvidado, listarConvidados, type DadosConvidado } from "./convidados";
import {
  abrirConvite,
  buscarNoConvite,
  conviteDaFamilia,
  linkDoConvite,
  MAXIMO_RESULTADOS,
  mensagemDoConvite,
  nomeCombina,
  responderConvite,
} from "./convite";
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

  it("pede ao menos 3 letras (na família, sem contar a palavra família)", async () => {
    const { planilha } = await montar();
    expect(await buscarNoConvite(planilha, " a n ", "nome")).toEqual({ tipo: "curta" });
    expect(await buscarNoConvite(planilha, "Família", "familia")).toEqual({ tipo: "curta" });
  });

  it("por nome: cada pessoa vem sozinha, com o nome da família ao lado", async () => {
    const { planilha, ana, bruno, lia } = await montar();
    expect(await buscarNoConvite(planilha, "bruno", "nome")).toEqual({
      tipo: "achou",
      convites: [{ id: bruno.id, familia: "Família Souza", nomes: ["Bruno Souza"] }],
    });
    expect(await buscarNoConvite(planilha, "souza", "nome")).toEqual({
      tipo: "achou",
      convites: [
        { id: ana.id, familia: "Família Souza", nomes: ["Ana Clara de Souza"] },
        { id: bruno.id, familia: "Família Souza", nomes: ["Bruno Souza"] },
        { id: lia.id, familia: "Família Souza", nomes: ["Lia Souza"] },
      ],
    });
  });

  it("por família: acha pelo nome da família e traz todos; sem reservados nem fornecedores", async () => {
    const { planilha, ana } = await montar();
    const souza = { tipo: "achou", convites: [{ id: ana.id, familia: "Família Souza", nomes: ["Ana Clara de Souza", "Bruno Souza", "Lia Souza"] }] };
    expect(await buscarNoConvite(planilha, "souza", "familia")).toEqual(souza);
    expect(await buscarNoConvite(planilha, "família souza", "familia")).toEqual(souza);
    expect(await buscarNoConvite(planilha, "bruno", "familia")).toEqual({ tipo: "nenhum" });
    expect(await buscarNoConvite(planilha, "reservado", "nome")).toEqual({ tipo: "nenhum" });
  });

  it("por família: só famílias; pessoas sem família com o sobrenome não entram nem contam", async () => {
    const { planilha, ana } = await montar();
    expect(await buscarNoConvite(planilha, "antonio", "familia")).toEqual({ tipo: "nenhum" });
    // muitos "Souza" sem família não atrapalham a busca pela Família Souza
    for (let i = 0; i < 10; i++) await adicionarConvidado(planilha, pessoa(`Carlos Souza ${i}`));
    const r = await buscarNoConvite(planilha, "souza", "familia");
    expect(r).toMatchObject({ tipo: "achou", convites: [{ id: ana.id, familia: "Família Souza" }] });
  });

  it("por família: mostra até 12 famílias; mais que isso pede o sobrenome completo", async () => {
    const planilha = new PlanilhaEmMemoria();
    for (let i = 1; i <= 13; i++) {
      const f = await adicionarFamilia(planilha, { nome: `Família Silva ${String(i).padStart(2, "0")}`, lado: "pedro", observacao: "" });
      await adicionarConvidado(planilha, pessoa(`Pessoa ${i}`, { familiaId: f.id }));
      if (i === 12) expect(await buscarNoConvite(planilha, "silva", "familia")).toMatchObject({ tipo: "achou" });
    }
    expect(await buscarNoConvite(planilha, "silva", "familia")).toEqual({ tipo: "muitos" });
  });

  it("com muitos nomes, pede o sobrenome em vez de mostrar a lista", async () => {
    const planilha = new PlanilhaEmMemoria();
    for (let i = 0; i <= MAXIMO_RESULTADOS; i++) await adicionarConvidado(planilha, pessoa(`Maria ${i}`));
    expect(await buscarNoConvite(planilha, "maria", "nome")).toEqual({ tipo: "muitos" });
  });
});

describe("abrir o convite", () => {
  it("traz quem buscou primeiro e a família depois, sem a vaga reservada", async () => {
    const { planilha, bruno } = await montar();
    const grupo = await abrirConvite(planilha, bruno.id);
    expect(grupo?.familia).toBe("Família Souza");
    expect(grupo?.membros.map((m) => m.nome)).toEqual(["Bruno Souza", "Ana Clara de Souza", "Lia Souza"]);
  });

  it("individual: só a pessoa, com o nome da família", async () => {
    const { planilha, bruno } = await montar();
    const grupo = await abrirConvite(planilha, bruno.id, true);
    expect(grupo).toMatchObject({ familia: "Família Souza", individual: true });
    expect(grupo?.membros.map((m) => m.nome)).toEqual(["Bruno Souza"]);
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

  it("individual: grava só a pessoa e não mexe na família", async () => {
    const { planilha, ana, bruno } = await montar();
    const r = await responderConvite(planilha, bruno.id, { [bruno.id]: "confirmado" }, "2026-11-23", true);
    expect(r).toEqual({ vao: 1, naoVao: 0, quem: "Bruno Souza" });
    const lista = await listarConvidados(planilha);
    expect(lista.find((c) => c.id === bruno.id)).toMatchObject({ presenca: "confirmado" });
    expect(lista.find((c) => c.id === ana.id)).toMatchObject({ presenca: "pendente" });
    await expect(
      responderConvite(planilha, bruno.id, { [bruno.id]: "confirmado", [ana.id]: "confirmado" }, "2026-11-23", true),
    ).rejects.toThrow("não é deste convite");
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

describe("link pessoal da família", () => {
  it("abre pelo primeiro membro que aparece no site (sem a vaga reservada)", async () => {
    const { planilha, ana } = await montar();
    const lista = await listarConvidados(planilha);
    const familiaId = lista.find((c) => c.id === ana.id)!.familiaId;
    expect(conviteDaFamilia(lista, familiaId)).toBe(ana.id);
    expect(conviteDaFamilia(lista, "nao-existe")).toBeNull();
    expect((await abrirConvite(planilha, ana.id))?.familia).toBe("Família Souza");
  });

  it("monta o link e a mensagem", () => {
    const link = linkDoConvite("https://casamento-sp.vercel.app/", "abc123");
    expect(link).toBe("https://casamento-sp.vercel.app/convite?c=abc123");
    const msg = mensagemDoConvite("Família Souza", link);
    expect(msg).toContain("Olá, Família Souza!");
    expect(msg).toContain(link);
  });
});
