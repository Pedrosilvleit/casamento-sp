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
