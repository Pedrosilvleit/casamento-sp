import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import {
  adicionarLancamento,
  editarLancamento,
  excluirLancamento,
  listarLancamentos,
  nomeDoMes,
  resumirMes,
  resumirPorMes,
  saldoAcumulado,
  type DadosLancamento,
} from "./financeiro-casados";

const lanc = (data: string, tipo: "entrada" | "saida", valor: number, descricao = "x"): DadosLancamento => ({
  data,
  tipo,
  descricao,
  categoria: "",
  valor,
});

async function planilhaComLancamentos() {
  const planilha = new PlanilhaEmMemoria();
  await adicionarLancamento(planilha, lanc("2027-08-05", "entrada", 5000, "Salário"));
  await adicionarLancamento(planilha, lanc("2027-08-10", "saida", 1800.5, "Aluguel"));
  await adicionarLancamento(planilha, lanc("2027-08-02", "saida", 450.25, "Mercado"));
  await adicionarLancamento(planilha, lanc("2027-09-05", "entrada", 5000, "Salário"));
  await adicionarLancamento(planilha, lanc("2027-09-12", "saida", 6000, "Viagem"));
  await adicionarLancamento(planilha, lanc("2027-11-01", "saida", 100, "Futuro"));
  return planilha;
}

describe("Financeiro Casados", () => {
  it("começa vazio", async () => {
    const planilha = new PlanilhaEmMemoria();
    expect(await listarLancamentos(planilha)).toEqual([]);
    expect(resumirPorMes([])).toEqual([]);
    expect(saldoAcumulado([], "2027-08-01")).toBe(0);
  });

  it("resume por mês, do mais recente para o mais antigo", async () => {
    const lista = await listarLancamentos(await planilhaComLancamentos());
    const meses = resumirPorMes(lista);

    expect(meses.map((m) => m.mes)).toEqual(["2027-11", "2027-09", "2027-08"]);
    expect(meses[2]).toMatchObject({ entradas: 5000, saidas: 2250.75, saldo: 2749.25 });
    expect(meses[2].lancamentos.map((l) => l.descricao)).toEqual(["Mercado", "Salário", "Aluguel"]);
    expect(meses[1]).toMatchObject({ entradas: 5000, saidas: 6000, saldo: -1000 });
  });

  it("mês sem lançamentos tem tudo zerado", () => {
    expect(resumirMes("2027-10", [])).toEqual({ mes: "2027-10", entradas: 0, saidas: 0, saldo: 0, lancamentos: [] });
  });

  it("saldo acumulado soma até o mês atual e ignora meses futuros", async () => {
    const lista = await listarLancamentos(await planilhaComLancamentos());
    expect(saldoAcumulado(lista, "2027-08-31")).toBe(2749.25);
    expect(saldoAcumulado(lista, "2027-10-15")).toBe(1749.25);
    expect(saldoAcumulado(lista, "2027-11-01")).toBe(1649.25);
  });

  it("edita, exclui e valida lançamentos com categoria livre", async () => {
    const planilha = new PlanilhaEmMemoria();
    const l = await adicionarLancamento(planilha, { ...lanc("2027-08-02", "saida", 450, "Mercado"), categoria: "  casa  " });
    expect(l.categoria).toBe("casa");
    await editarLancamento(planilha, l.id, { ...lanc("2027-08-03", "saida", 500, "Mercado do mês"), categoria: "mercado" });
    expect(await listarLancamentos(planilha)).toMatchObject([{ descricao: "Mercado do mês", valor: 500, categoria: "mercado" }]);
    await excluirLancamento(planilha, l.id);
    expect(await listarLancamentos(planilha)).toEqual([]);
    await expect(adicionarLancamento(planilha, lanc("2027-08-02", "saida", 0))).rejects.toThrow("maior que zero");
    await expect(adicionarLancamento(planilha, lanc("2027-08-02", "saida", 10, " "))).rejects.toThrow("descrição");
  });

  it("nomeia os meses em português", () => {
    expect(nomeDoMes("2027-03")).toBe("março de 2027");
  });
});
