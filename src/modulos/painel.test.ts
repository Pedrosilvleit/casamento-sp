import { describe, expect, it } from "vitest";
import { convidadosPorFamilia, gastosPorCategoria, ranquear, respostas, somarPorMes } from "./painel";

describe("gráficos do Início", () => {
  it("ranking: maiores primeiro, zeros fora e o excesso vira 'Outros'", () => {
    const itens = [5, 1, 0, 9, 3, 2].map((v, i) => ({ id: String(i), rotulo: `I${i}`, valor: v }));
    expect(ranquear(itens, 3).map((i) => [i.rotulo, i.valor])).toEqual([
      ["I3", 9],
      ["I0", 5],
      ["Outros (3)", 6],
    ]);
    expect(ranquear(itens, 10)).toHaveLength(5);
  });

  it("convidados por família contam o total e os confirmados; sem família fica de fora", () => {
    const c = (familiaId: string, presenca: "pendente" | "confirmado" | "nao_vai" = "pendente") => ({ familiaId, presenca });
    const r = convidadosPorFamilia(
      [c("f1", "confirmado"), c("f1"), c("f2"), c(""), c("apagada")],
      [{ id: "f1", nome: "Medeiros" }, { id: "f2", nome: "Leite" }],
    );
    expect(r).toEqual([
      { id: "f1", rotulo: "Medeiros", valor: 2, detalhe: "1 de 2 confirmados" },
      { id: "f2", rotulo: "Leite", valor: 1, detalhe: "0 de 1 confirmados" },
    ]);
  });

  it("soma por mês preenche os meses vazios no meio, inclusive na virada do ano", () => {
    expect(somarPorMes([
      { data: "2026-11-05", valor: 100.1 },
      { data: "2026-11-20", valor: 0.2 },
      { data: "2027-01-10", valor: 50 },
    ])).toEqual([
      { mes: "2026-11", valor: 100.3 },
      { mes: "2026-12", valor: 0 },
      { mes: "2027-01", valor: 50 },
    ]);
    expect(somarPorMes([])).toEqual([]);
  });

  it("gastos do mês por categoria ignoram entradas e outros meses", () => {
    const l = (data: string, tipo: "entrada" | "saida", valor: number, categoriaId: string) => ({ data, tipo, valor, categoriaId });
    const r = gastosPorCategoria(
      [l("2026-11-01", "saida", 40, "comida"), l("2026-11-03", "saida", 60, "comida"), l("2026-11-02", "saida", 200, "gas"),
        l("2026-11-05", "entrada", 999, "sal"), l("2026-10-30", "saida", 500, "comida")],
      [{ id: "comida", nome: "Comida", diario: true }, { id: "gas", nome: "Gasolina", diario: true }],
      "2026-11",
    );
    expect(r.map((i) => [i.rotulo, i.valor])).toEqual([["Gasolina", 200], ["Comida", 100]]);
  });

  it("respostas na ordem da barra", () => {
    expect(respostas([{ familiaId: "", presenca: "confirmado" }, { familiaId: "", presenca: "nao_vai" }, { familiaId: "", presenca: "pendente" }, { familiaId: "", presenca: "pendente" }]))
      .toEqual({ confirmados: 1, pendentes: 2, naoVao: 1 });
  });
});
