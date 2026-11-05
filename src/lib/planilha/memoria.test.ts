import { describe, expect, it } from "vitest";
import { contratoAcessoPlanilha } from "./contrato";
import { letraDaColuna } from "./google";
import { PlanilhaEmMemoria } from "./memoria";

contratoAcessoPlanilha("em memória", (abas) => new PlanilhaEmMemoria(abas));

describe("letraDaColuna", () => {
  it("converte números de coluna em letras", () => {
    expect([1, 8, 26, 27, 52].map(letraDaColuna)).toEqual(["A", "H", "Z", "AA", "AZ"]);
  });
});
