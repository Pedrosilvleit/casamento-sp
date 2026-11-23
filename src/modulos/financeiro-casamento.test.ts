import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import {
  ABA_CONTRATOS,
  ABA_PAGAMENTOS,
  acharBuffet,
  adicionarContrato,
  adicionarPagamento,
  editarPagamento,
  excluirContrato,
  excluirPagamento,
  listarPagamentos,
  mesesRestantes,
  resumirFinanceiro,
} from "./financeiro-casamento";

/** Buffet com os pagamentos reais da "Cópia de FINANCEIRO". */
async function planilhaComBuffet() {
  const planilha = new PlanilhaEmMemoria();
  const buffet = await adicionarContrato(planilha, {
    nome: "Buffet",
    valorTotal: 52000,
    prazo: "2027-06-25",
    situacao: "em_aberto",
    observacao: "",
  });
  const pagamentos: [string, "entrada" | "parcela", number][] = [
    ["2026-03-01", "entrada", 7800],
    ["2026-03-01", "parcela", 3093.31],
    ["2026-04-01", "parcela", 1600],
    ["2026-05-01", "parcela", 1748.13],
    ["2026-06-01", "parcela", 950],
    ["2026-07-01", "parcela", 3700],
    ["2026-08-01", "parcela", 1000],
    ["2026-09-01", "parcela", 3700],
    ["2026-10-01", "parcela", 1300],
  ];
  for (const [data, tipo, valor] of pagamentos) {
    await adicionarPagamento(planilha, { data, contratoId: buffet.id, tipo, valor, observacao: "" });
  }
  return { planilha, buffet };
}

describe("meses restantes até o prazo", () => {
  it("conta do mês atual até o mês do prazo, incluindo os dois", () => {
    expect(mesesRestantes("2026-11-05", "2027-06-25")).toBe(8);
    expect(mesesRestantes("2026-11-30", "2027-06-25")).toBe(8);
    expect(mesesRestantes("2026-12-01", "2027-06-25")).toBe(7);
    expect(mesesRestantes("2027-06-20", "2027-06-25")).toBe(1);
    expect(mesesRestantes("2027-07-01", "2027-06-25")).toBe(0);
  });
});

describe("resumo do buffet com os dados reais", () => {
  it("em novembro de 2026: pago R$24.891,44, saldo R$27.108,56, 8 meses, R$3.388,57 por mês", async () => {
    const { planilha } = await planilhaComBuffet();
    const { resumos, totais } = await resumirFinanceiro(planilha, "2026-11-05");
    const buffet = acharBuffet(resumos)!;

    expect(buffet).toMatchObject({
      pago: 24891.44,
      saldo: 27108.56,
      meses: 8,
      valorMensal: 3388.57,
      quitado: false,
      prazoVencido: false,
    });
    expect(buffet.pagamentos).toHaveLength(9);
    expect(totais).toEqual({ valorTotal: 52000, pago: 24891.44, restante: 27108.56 });
  });

  it("um pagamento no mês atual reduz o saldo mas não tira o mês da conta", async () => {
    const { planilha, buffet } = await planilhaComBuffet();
    await adicionarPagamento(planilha, {
      data: "2026-11-03",
      contratoId: buffet.id,
      tipo: "parcela",
      valor: 1000,
      observacao: "",
    });
    const resumo = acharBuffet((await resumirFinanceiro(planilha, "2026-11-05")).resumos)!;
    expect(resumo).toMatchObject({ saldo: 26108.56, meses: 8, valorMensal: 3263.57 });
  });

  it("na virada do mês, o mês que terminou sai da conta", async () => {
    const { planilha } = await planilhaComBuffet();
    const resumo = acharBuffet((await resumirFinanceiro(planilha, "2026-12-01")).resumos)!;
    expect(resumo).toMatchObject({ meses: 7, valorMensal: 3872.66 }); // 27108,56 ÷ 7 arredondado para cima
  });

  it("prazo vencido com saldo: alerta e o valor mensal é o saldo inteiro", async () => {
    const { planilha } = await planilhaComBuffet();
    const resumo = acharBuffet((await resumirFinanceiro(planilha, "2027-06-26")).resumos)!;
    expect(resumo).toMatchObject({ prazoVencido: true, meses: 0, valorMensal: 27108.56 });
  });

  it("saldo zerado: quitado e valor mensal zero", async () => {
    const { planilha, buffet } = await planilhaComBuffet();
    await adicionarPagamento(planilha, {
      data: "2026-11-10",
      contratoId: buffet.id,
      tipo: "parcela",
      valor: 27108.56,
      observacao: "quitação",
    });
    const resumo = acharBuffet((await resumirFinanceiro(planilha, "2026-11-10")).resumos)!;
    expect(resumo).toMatchObject({ saldo: 0, valorMensal: 0, quitado: true, prazoVencido: false });
  });
});

describe("contratos e pagamentos", () => {
  it("Storymaker quitado aparece depois dos contratos em aberto e não soma no restante", async () => {
    const { planilha } = await planilhaComBuffet();
    const story = await adicionarContrato(planilha, {
      nome: "Storymaker",
      valorTotal: 600,
      prazo: "2026-11-30",
      situacao: "quitado",
      observacao: "",
    });
    await adicionarPagamento(planilha, { data: "2026-05-01", contratoId: story.id, tipo: "parcela", valor: 60, observacao: "" });
    for (const mes of ["06", "07", "08", "09", "10", "11"]) {
      await adicionarPagamento(planilha, { data: `2026-${mes}-01`, contratoId: story.id, tipo: "parcela", valor: 90, observacao: "" });
    }

    const { resumos, totais } = await resumirFinanceiro(planilha, "2026-11-05");

    expect(resumos.map((r) => r.contrato.nome)).toEqual(["Buffet", "Storymaker"]);
    expect(resumos[1]).toMatchObject({ pago: 600, saldo: 0, quitado: true });
    expect(totais).toEqual({ valorTotal: 52600, pago: 25491.44, restante: 27108.56 });
  });

  it("grava valores com duas casas e datas ISO na aba Financeiro Casamento", async () => {
    const { planilha, buffet } = await planilhaComBuffet();
    const bruto = (await planilha.lerAbaBruta(ABA_PAGAMENTOS.nome))!;
    expect(bruto[0]).toEqual(["id", "data", "contrato_id", "tipo", "valor", "observacao"]);
    expect(bruto[1].slice(1)).toEqual(["2026-03-01", buffet.id, "entrada", "7800.00", ""]);
  });

  it("edita e exclui pagamentos, e o saldo acompanha", async () => {
    const { planilha } = await planilhaComBuffet();
    const [entrada, primeira] = await listarPagamentos(planilha);
    await editarPagamento(planilha, primeira.id, { ...primeira, valor: 3093.31 + 100 });
    await excluirPagamento(planilha, entrada.id);
    const resumo = acharBuffet((await resumirFinanceiro(planilha, "2026-11-05")).resumos)!;
    expect(resumo.saldo).toBe(27108.56 + 7800 - 100);
  });

  it("excluir o contrato apaga os pagamentos dele", async () => {
    const { planilha, buffet } = await planilhaComBuffet();
    await excluirContrato(planilha, buffet.id);
    expect(await listarPagamentos(planilha)).toEqual([]);
    expect((await resumirFinanceiro(planilha, "2026-11-05")).resumos).toEqual([]);
  });

  it("grava categoria e valor orçado no fim da aba Contratos (vazio quando não informado)", async () => {
    const planilha = new PlanilhaEmMemoria();
    await adicionarContrato(planilha, { nome: "Buffet", valorTotal: 52000, prazo: "2027-06-25", situacao: "em_aberto", observacao: "" });
    await adicionarContrato(planilha, {
      nome: "Fotógrafo",
      valorTotal: 8000,
      prazo: "2027-05-31",
      situacao: "em_aberto",
      observacao: "",
      categoria: "Foto & Vídeo",
      valorOrcado: 7000,
    });
    const bruto = (await planilha.lerAbaBruta(ABA_CONTRATOS.nome))!;
    expect(bruto[0]).toEqual(["id", "nome", "valor_total", "prazo", "situacao", "observacao", "categoria", "valor_orcado"]);
    expect(bruto[1].slice(6)).toEqual(["", ""]);
    expect(bruto[2].slice(6)).toEqual(["Foto & Vídeo", "7000.00"]);
  });

  it("item planejado: sem valor fechado usa o orçado, assume o prazo do casamento e fica fora dos totais", async () => {
    const { planilha } = await planilhaComBuffet();
    const vestido = await adicionarContrato(planilha, {
      nome: "Vestido",
      valorTotal: 0,
      prazo: "",
      situacao: "planejado",
      observacao: "",
      valorOrcado: 6000,
    });
    expect(vestido).toMatchObject({ situacao: "planejado", prazo: "2027-06-25", valorOrcado: 6000, categoria: "" });

    const { resumos, totais } = await resumirFinanceiro(planilha, "2026-11-05");
    const resumo = resumos.find((r) => r.contrato.id === vestido.id)!;
    expect(resumo).toMatchObject({ saldo: 6000, meses: 8, valorMensal: 750, quitado: false });
    expect(totais).toEqual({ valorTotal: 52000, pago: 24891.44, restante: 27108.56 });
  });

  it("item planejado precisa de um valor orçado", async () => {
    const planilha = new PlanilhaEmMemoria();
    await expect(
      adicionarContrato(planilha, { nome: "Alianças", valorTotal: 0, prazo: "", situacao: "planejado", observacao: "" }),
    ).rejects.toThrow("orçado");
  });

  it("valida os dados do formulário", async () => {
    const planilha = new PlanilhaEmMemoria();
    await expect(
      adicionarContrato(planilha, { nome: "X", valorTotal: 0, prazo: "2027-01-01", situacao: "em_aberto", observacao: "" }),
    ).rejects.toThrow("maior que zero");
    await expect(
      adicionarPagamento(planilha, { data: "", contratoId: "c", tipo: "parcela", valor: 10, observacao: "" }),
    ).rejects.toThrow("data");
  });
});
