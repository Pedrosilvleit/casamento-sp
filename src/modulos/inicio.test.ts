import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import { adicionarConvidado, alternarPresenca } from "./convidados";
import { adicionarContrato, adicionarPagamento } from "./financeiro-casamento";
import { adicionarLancamentoCasal, criarCategoriasSugeridas, listarCategorias, salvarConfigCasal } from "./casal";
import { DATA_CASAMENTO, contagemRegressiva, diasAte, montarInicio } from "./inicio";

describe("contagem regressiva", () => {
  it("conta os dias até o casamento, sem errar com horário de verão", () => {
    expect(DATA_CASAMENTO).toBe("2027-07-25");
    expect(diasAte(DATA_CASAMENTO, "2027-07-24")).toBe(1);
    expect(diasAte(DATA_CASAMENTO, DATA_CASAMENTO)).toBe(0);
    expect(diasAte(DATA_CASAMENTO, "2026-11-11")).toBe(256);
    expect(diasAte(DATA_CASAMENTO, "2027-07-26")).toBe(-1);
  });
});
import { BLOCOS_INICIO, definirVisibilidade, lerVisibilidade } from "./preferencias";

const PEDRO = "pedrosilv.leit@gmail.com";
const SOPHIA = "somedeiros14@gmail.com";

describe("preferências da tela inicial", () => {
  it("sem nada salvo, todos os widgets aparecem", async () => {
    const v = await lerVisibilidade(new PlanilhaEmMemoria(), PEDRO);
    expect(Object.keys(v)).toEqual([...BLOCOS_INICIO]);
    expect(Object.values(v).every(Boolean)).toBe(true);
  });

  it("cada pessoa tem a sua escolha, salva na aba Preferências", async () => {
    const planilha = new PlanilhaEmMemoria();
    await definirVisibilidade(planilha, PEDRO, "casal_projecao", false);
    await definirVisibilidade(planilha, "SOMEDEIROS14@gmail.com", "convidados_familias", false);
    await definirVisibilidade(planilha, PEDRO, "casal_projecao", true);
    await definirVisibilidade(planilha, PEDRO, "avisos", false);

    const pedro = await lerVisibilidade(planilha, PEDRO);
    const sophia = await lerVisibilidade(planilha, SOPHIA);
    expect([pedro.casal_projecao, pedro.avisos, pedro.convidados_familias]).toEqual([true, false, true]);
    expect([sophia.casal_projecao, sophia.avisos, sophia.convidados_familias]).toEqual([true, true, false]);
    // Uma linha por pessoa e bloco: mudar de novo atualiza em vez de duplicar.
    expect((await planilha.lerAbaBruta("Preferências"))!.length).toBe(1 + 3);
  });
});

describe("resumo da tela inicial", () => {
  it("junta convidados, buffet e os Lançamentos Casal", async () => {
    const planilha = new PlanilhaEmMemoria();
    const ana = await adicionarConvidado(planilha, { nome: "Ana", tipo: "adulto", ate10Anos: false, familiaId: "", observacao: "" });
    await adicionarConvidado(planilha, { nome: "Bia", tipo: "adulto", ate10Anos: false, familiaId: "", observacao: "" });
    await alternarPresenca(planilha, ana.id, "2026-11-05");
    const buffet = await adicionarContrato(planilha, { nome: "Buffet", valorTotal: 52000, prazo: "2027-06-25", situacao: "em_aberto", observacao: "" });
    await adicionarPagamento(planilha, { data: "2026-03-01", contratoId: buffet.id, tipo: "entrada", valor: 24891.44, observacao: "" });
    await criarCategoriasSugeridas(planilha);
    const salario = (await listarCategorias(planilha)).find((c) => c.nome === "Salário")!;
    await salvarConfigCasal(planilha, { saldoInicial: 500, dataInicial: "2026-11-01" });
    await adicionarLancamentoCasal(planilha, { data: "2026-11-02", tipo: "entrada", valor: 1000, categoriaId: salario.id, descricao: "", fixoId: "" }, PEDRO);

    const inicio = await montarInicio(planilha, PEDRO, "2026-11-05");

    expect(inicio.convidados).toMatchObject({ confirmados: 1, pendentes: 1, naoVao: 0, vagasRestantes: 198 });
    expect(inicio.buffet).toMatchObject({ pago: 24891.44, saldo: 27108.56, valorMensal: 3388.57 });
    // sem médias de diário cadastradas, o diário é zero: saldo = 500 + 1.000
    expect(inicio.casal).toMatchObject({ configurado: true, saldoHoje: 1500, faixaHoje: "bom", saldoFimDoMes: 1500 });
    expect(inicio.visibilidade.financeiro_contratos).toBe(true);
  });

  it("sem contrato chamado Buffet nem saldo inicial, os blocos ficam sem dados", async () => {
    const inicio = await montarInicio(new PlanilhaEmMemoria(), PEDRO, "2026-11-05");
    expect(inicio.buffet).toBeUndefined();
    expect(inicio.casal.configurado).toBe(false);
  });
});

describe("contagem regressiva até as 19h do casamento", () => {
  const as = (dataHora: string) => Date.parse(`${dataHora}-03:00`);

  it("meses de calendário, dias, horas, minutos e segundos", () => {
    expect(contagemRegressiva(as("2026-11-12T15:00:00"))).toEqual({ meses: 8, dias: 13, horas: 4, minutos: 0, segundos: 0, chegou: false });
    expect(contagemRegressiva(as("2027-07-25T18:58:30"))).toEqual({ meses: 0, dias: 0, horas: 0, minutos: 1, segundos: 30, chegou: false });
    // ainda não completou o mês (25/06 às 20h → 25/07 às 19h): 29 dias e 23 horas
    expect(contagemRegressiva(as("2027-06-25T20:00:00"))).toMatchObject({ meses: 0, dias: 29, horas: 23 });
    expect(contagemRegressiva(as("2027-06-25T19:00:00"))).toMatchObject({ meses: 1, dias: 0, horas: 0 });
  });

  it("dia 31 não pula mês (31/01 + 1 mês = 28/02)", () => {
    expect(contagemRegressiva(as("2027-01-31T19:00:00"), "2027-03-01T19:00:00-03:00")).toMatchObject({ meses: 1, dias: 1 });
  });

  it("depois da hora: chegou", () => {
    expect(contagemRegressiva(as("2027-07-25T19:00:00")).chegou).toBe(true);
    expect(contagemRegressiva(as("2027-08-01T10:00:00")).chegou).toBe(true);
  });
});
