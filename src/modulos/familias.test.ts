import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import {
  adicionarConvidado,
  alternarPresenca,
  editarConvidado,
  listarConvidados,
  type DadosConvidado,
} from "./convidados";
import {
  adicionarFamilia,
  editarFamilia,
  excluirFamilia,
  listarFamilias,
  resumirFamilia,
} from "./familias";

const pessoa = (nome: string, familiaId = ""): DadosConvidado => ({
  nome,
  tipo: "adulto",
  ate10Anos: false,
  familiaId,
  observacao: "",
});

describe("famílias", () => {
  it("cadastra, lista em ordem alfabética e edita", async () => {
    const planilha = new PlanilhaEmMemoria();
    const m = await adicionarFamilia(planilha, { nome: "Medeiros", lado: "sophia", observacao: "" });
    await adicionarFamilia(planilha, { nome: "Leite", lado: "pedro", observacao: "" });
    await editarFamilia(planilha, m.id, { nome: "Família Medeiros", lado: "ambos", observacao: "mesa 3" });

    expect(await listarFamilias(planilha)).toMatchObject([
      { nome: "Família Medeiros", lado: "ambos", observacao: "mesa 3" },
      { nome: "Leite", lado: "pedro" },
    ]);
  });

  it("recusa família sem nome", async () => {
    await expect(
      adicionarFamilia(new PlanilhaEmMemoria(), { nome: " ", lado: "ambos", observacao: "" }),
    ).rejects.toThrow("Informe o nome");
  });

  it("liga convidados à família e conta quantos confirmaram", async () => {
    const planilha = new PlanilhaEmMemoria();
    const familia = await adicionarFamilia(planilha, { nome: "Medeiros", lado: "sophia", observacao: "" });
    const marcelo = await adicionarConvidado(planilha, pessoa("Marcelo"));
    await editarConvidado(planilha, marcelo.id, pessoa("Marcelo", familia.id));
    const juliana = await adicionarConvidado(planilha, pessoa("Juliana", familia.id));
    await adicionarConvidado(planilha, pessoa("Outra pessoa"));
    await alternarPresenca(planilha, juliana.id, "2026-11-05");

    const resumo = resumirFamilia(familia, await listarConvidados(planilha));

    expect(resumo.membros.map((c) => c.nome)).toEqual(["Juliana", "Marcelo"]);
    expect(resumo).toMatchObject({ confirmados: 1, pendentes: 1, naoVao: 0 });
  });

  it("ao excluir a família, os convidados ficam sem família e não são apagados", async () => {
    const planilha = new PlanilhaEmMemoria();
    const familia = await adicionarFamilia(planilha, { nome: "Medeiros", lado: "sophia", observacao: "" });
    const outra = await adicionarFamilia(planilha, { nome: "Leite", lado: "pedro", observacao: "" });
    await adicionarConvidado(planilha, pessoa("Marcelo", familia.id));
    await adicionarConvidado(planilha, pessoa("Juliana", familia.id));
    await adicionarConvidado(planilha, pessoa("Livia", outra.id));

    await excluirFamilia(planilha, familia.id);

    expect((await listarFamilias(planilha)).map((f) => f.nome)).toEqual(["Leite"]);
    expect((await listarConvidados(planilha)).map((c) => [c.nome, c.familiaId])).toEqual([
      ["Marcelo", ""],
      ["Juliana", ""],
      ["Livia", outra.id],
    ]);
  });
});

describe("adicionar várias pessoas numa família", () => {
  it("põe todos na família, tira de outra família e ignora quem já é dela", async () => {
    const { adicionarConvidado, listarConvidados } = await import("./convidados");
    const { adicionarFamilia, adicionarNaFamilia } = await import("./familias");
    const planilha = new PlanilhaEmMemoria();
    const souza = await adicionarFamilia(planilha, { nome: "Família Souza", lado: "sophia", observacao: "" });
    const lima = await adicionarFamilia(planilha, { nome: "Família Lima", lado: "pedro", observacao: "" });
    const base = { tipo: "adulto" as const, ate10Anos: false, observacao: "" };
    const ana = await adicionarConvidado(planilha, { ...base, nome: "Ana", familiaId: "" });
    const bia = await adicionarConvidado(planilha, { ...base, nome: "Bia", familiaId: lima.id });
    const caio = await adicionarConvidado(planilha, { ...base, nome: "Caio", familiaId: souza.id });

    const nomes = await adicionarNaFamilia(planilha, souza.id, [ana.id, bia.id, caio.id]);
    expect(nomes).toEqual(["Ana", "Bia"]);
    const lista = await listarConvidados(planilha);
    expect(lista.filter((c) => c.familiaId === souza.id).map((c) => c.nome).sort()).toEqual(["Ana", "Bia", "Caio"]);
  });

  it("recusa família inexistente, seleção vazia, gente que sumiu e vaga reservada", async () => {
    const { adicionarConvidado } = await import("./convidados");
    const { adicionarFamilia, adicionarNaFamilia } = await import("./familias");
    const planilha = new PlanilhaEmMemoria();
    const souza = await adicionarFamilia(planilha, { nome: "Família Souza", lado: "sophia", observacao: "" });
    const base = { tipo: "adulto" as const, ate10Anos: false, observacao: "", familiaId: "" };
    const ana = await adicionarConvidado(planilha, { ...base, nome: "Ana" });
    const vaga = await adicionarConvidado(planilha, { ...base, nome: "", reservado: true });
    await expect(adicionarNaFamilia(planilha, "nao-existe", [ana.id])).rejects.toThrow("Família não encontrada");
    await expect(adicionarNaFamilia(planilha, souza.id, [])).rejects.toThrow("pelo menos uma");
    await expect(adicionarNaFamilia(planilha, souza.id, [ana.id, "sumiu"])).rejects.toThrow("não está mais na lista");
    await expect(adicionarNaFamilia(planilha, souza.id, [vaga.id])).rejects.toThrow("Vagas reservadas");
  });
});
