import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import { calcularDias } from "./casal-calculo";
import {
  adicionarLancamentoCasal,
  adicionarMovimento,
  carregarCasal,
  confirmarContaFixa,
  criarCategoriasSugeridas,
  excluirCategoria,
  lerAjustesCiclo,
  lerConfigCasal,
  lerTetoCasamento,
  listarCategorias,
  mediaRealPorCategoria,
  paraCalculo,
  salvarCategoria,
  salvarAjustesCiclo,
  salvarConfigCasal,
  salvarContaFixa,
  salvarInvestimento,
  guardadoPorFinalidade,
  listarInvestimentos,
  listarMovimentos,
  salvarTetoCasamento,
} from "./casal";

const PEDRO = "pedrosilv.leit@gmail.com";

async function comCategorias() {
  const planilha = new PlanilhaEmMemoria();
  await criarCategoriasSugeridas(planilha);
  const cats = await listarCategorias(planilha);
  const id = (nome: string) => cats.find((c) => c.nome === nome)!.id;
  return { planilha, id };
}

describe("categorias", () => {
  it("cria as sugeridas uma vez só, com as do dia a dia marcadas como diário", async () => {
    const planilha = new PlanilhaEmMemoria();
    expect(await criarCategoriasSugeridas(planilha)).toBeGreaterThan(5);
    expect(await criarCategoriasSugeridas(planilha)).toBe(0);
    const cats = await listarCategorias(planilha);
    expect(cats.find((c) => c.nome === "Comida")).toMatchObject({ tipo: "saida", diario: true });
    expect(cats.find((c) => c.nome === "Salário")).toMatchObject({ tipo: "entrada", diario: false });
  });

  it("não repete nome e entrada nunca entra no diário", async () => {
    const { planilha } = await comCategorias();
    await expect(salvarCategoria(planilha, { nome: " comida ", tipo: "saida", diario: true, mediaMensal: 0 })).rejects.toThrow("Já existe");
    const bonus = await salvarCategoria(planilha, { nome: "Bônus", tipo: "entrada", diario: true, mediaMensal: 300 });
    expect(bonus.diario).toBe(false);
  });

  it("não exclui categoria que tem lançamentos", async () => {
    const { planilha, id } = await comCategorias();
    await adicionarLancamentoCasal(planilha, { data: "2026-11-10", tipo: "saida", valor: 30, categoriaId: id("Comida"), descricao: "", fixoId: "" }, PEDRO);
    await expect(excluirCategoria(planilha, id("Comida"))).rejects.toThrow("lançamentos");
  });
});

describe("lançamentos e contas fixas", () => {
  it("recusa categoria do tipo errado e usa o nome da categoria quando não há descrição", async () => {
    const { planilha, id } = await comCategorias();
    await expect(
      adicionarLancamentoCasal(planilha, { data: "2026-11-10", tipo: "entrada", valor: 30, categoriaId: id("Comida"), descricao: "", fixoId: "" }, PEDRO),
    ).rejects.toThrow("é de saída");
    const l = await adicionarLancamentoCasal(planilha, { data: "2026-11-10", tipo: "saida", valor: 30, categoriaId: id("Comida"), descricao: " ", fixoId: "" }, PEDRO);
    expect(l).toMatchObject({ descricao: "Comida", valor: 30, autor: PEDRO });
  });

  it("confirmar uma conta fixa cria o lançamento ligado a ela e tira das pendentes", async () => {
    const { planilha, id } = await comCategorias();
    await salvarConfigCasal(planilha, { saldoInicial: 1000, dataInicial: "2026-11-01" });
    const salario = await salvarContaFixa(planilha, { descricao: "Salário", tipo: "entrada", valor: 2300, dia: 5, categoriaId: id("Salário"), inicio: "2026-11", fim: "" });

    let calc = calcularDias(paraCalculo(await carregarCasal(planilha), "2026-11-11", 0));
    expect(calc.pendentes.map((p) => p.descricao)).toEqual(["Salário"]);

    await confirmarContaFixa(planilha, salario.id, "2026-11-05", 2300, PEDRO);
    calc = calcularDias(paraCalculo(await carregarCasal(planilha), "2026-11-11", 0));
    expect(calc.pendentes).toEqual([]);
    expect(calc.dias.find((d) => d.data === "2026-11-05")!.entradas).toBe(2300);
  });

  it("valida o dia e os meses da conta fixa", async () => {
    const { planilha, id } = await comCategorias();
    const base = { descricao: "Aluguel", tipo: "saida" as const, valor: 1500, categoriaId: id("Contas da casa"), inicio: "2026-11", fim: "" };
    await expect(salvarContaFixa(planilha, { ...base, dia: 32 })).rejects.toThrow("1 a 31");
    await expect(salvarContaFixa(planilha, { ...base, dia: 10, fim: "2026-10" })).rejects.toThrow("depois do início");
  });
});

describe("saldo inicial e investimentos", () => {
  it("guarda e lê o saldo inicial (atualiza em vez de duplicar)", async () => {
    const planilha = new PlanilhaEmMemoria();
    expect(await lerConfigCasal(planilha)).toEqual({ saldoInicial: 0, dataInicial: "" });
    await salvarConfigCasal(planilha, { saldoInicial: 1234.5, dataInicial: "2026-11-01" });
    await salvarConfigCasal(planilha, { saldoInicial: -200, dataInicial: "2026-11-02" });
    expect(await lerConfigCasal(planilha)).toEqual({ saldoInicial: -200, dataInicial: "2026-11-02" });
    expect((await planilha.lerAbaBruta("Config Casal"))!.length).toBe(3);
  });

  it("reserva mínima e marco do ciclo: padrão zero, guarda sem mexer no saldo inicial", async () => {
    const { planilha, id } = await comCategorias();
    expect(await lerAjustesCiclo(planilha)).toEqual({ reservaMinima: 0, marcoId: "" });
    await salvarConfigCasal(planilha, { saldoInicial: 1000, dataInicial: "2026-11-01" });
    const salario = await salvarContaFixa(planilha, { descricao: "Salário", tipo: "entrada", valor: 2300, dia: 5, categoriaId: id("Salário"), inicio: "2026-11", fim: "" });
    const aluguel = await salvarContaFixa(planilha, { descricao: "Aluguel", tipo: "saida", valor: 900, dia: 10, categoriaId: id("Contas da casa"), inicio: "2026-11", fim: "" });
    await salvarAjustesCiclo(planilha, { reservaMinima: 500.5, marcoId: salario.id });
    await salvarAjustesCiclo(planilha, { reservaMinima: 800, marcoId: salario.id });
    expect(await lerAjustesCiclo(planilha)).toEqual({ reservaMinima: 800, marcoId: salario.id });
    expect(await lerConfigCasal(planilha)).toEqual({ saldoInicial: 1000, dataInicial: "2026-11-01" });
    await expect(salvarAjustesCiclo(planilha, { reservaMinima: -1, marcoId: "" })).rejects.toThrow("zero para cima");
    await expect(salvarAjustesCiclo(planilha, { reservaMinima: 0, marcoId: aluguel.id })).rejects.toThrow("entrada");
  });

  it("aporte só em investimento existente e a taxa é ao mês", async () => {
    const planilha = new PlanilhaEmMemoria();
    await expect(salvarInvestimento(planilha, { nome: "CDB", tipo: "", taxaMensal: 90, observacao: "" })).rejects.toThrow("ao mês");
    const cdb = await salvarInvestimento(planilha, { nome: "CDB", tipo: "Renda fixa", taxaMensal: 0.9, observacao: "" });
    await expect(adicionarMovimento(planilha, { investimentoId: "x", data: "2026-11-01", tipo: "aporte", valor: 10, observacao: "" })).rejects.toThrow("não encontrado");
    const m = await adicionarMovimento(planilha, { investimentoId: cdb.id, data: "2026-11-01", tipo: "aporte", valor: 500, observacao: "" });
    expect(m).toMatchObject({ tipo: "aporte", valor: 500 });
  });
});

describe("média real por categoria", () => {
  it("média dos últimos meses completos, só desde o início do controle", () => {
    const l = (data: string, valor: number) => ({ id: data, data, tipo: "saida" as const, valor, categoriaId: "comida", descricao: "", fixoId: "" });
    const lancamentos = [l("2026-08-10", 999), l("2026-09-10", 600), l("2026-10-05", 300), l("2026-10-20", 300), l("2026-11-02", 50)];
    expect(mediaRealPorCategoria(lancamentos, "2026-11-11", "2026-09-01").get("comida")).toBe(600); // set e out
    expect(mediaRealPorCategoria(lancamentos, "2026-11-11", "2026-01-01").get("comida")).toBe(733); // ago, set, out
  });
});

describe("teto do casamento", () => {
  it("começa em zero, grava na Config Casal e atualiza a mesma linha", async () => {
    const planilha = new PlanilhaEmMemoria();
    expect(await lerTetoCasamento(planilha)).toBe(0);
    await salvarTetoCasamento(planilha, 80000);
    await salvarTetoCasamento(planilha, 75000.5);
    expect(await lerTetoCasamento(planilha)).toBe(75000.5);
    const bruto = (await planilha.lerAbaBruta("Config Casal"))!;
    expect(bruto.slice(1).map((l) => l.slice(1))).toEqual([["teto_casamento", "75000.50"]]);
    await expect(salvarTetoCasamento(planilha, -1)).rejects.toThrow("zero");
  });
});

describe("finalidade do dinheiro guardado", () => {
  it("vazio é casamento; a decidir e outros ficam fora da cobertura; editar sem informar mantém", async () => {
    const planilha = new PlanilhaEmMemoria();
    const base = { tipo: "", taxaMensal: 0, observacao: "" };
    const guardar = async (nome: string, valor: number, finalidade?: "a_decidir" | "outros") => {
      const i = await salvarInvestimento(planilha, { ...base, nome, finalidade });
      await adicionarMovimento(planilha, { investimentoId: i.id, data: "2026-12-01", tipo: "saldo", valor, observacao: "" });
      return i;
    };
    expect((await guardar("Antiga", 100)).finalidade).toBe("casamento");
    const d = await guardar("Presente", 250.5, "a_decidir");
    await guardar("Viagem", 40, "outros");
    expect((await salvarInvestimento(planilha, { ...base, nome: "Presente" }, d.id)).finalidade).toBe("a_decidir");
    const totais = async () => guardadoPorFinalidade(await listarInvestimentos(planilha), await listarMovimentos(planilha));
    expect(await totais()).toEqual({ casamento: 100, aDecidir: 250.5 });
    await salvarInvestimento(planilha, { ...base, nome: "Presente", finalidade: "casamento" }, d.id);
    expect(await totais()).toEqual({ casamento: 350.5, aDecidir: 0 });
  });
});
