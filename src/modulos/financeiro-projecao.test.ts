import { describe, expect, it } from "vitest";
import { resumirContrato, type Contrato, type Pagamento } from "./financeiro-casamento";
import {
  analisarOrcamentoCasamento,
  projetarCronogramaCasamento,
  simularFinanceiroCasamento,
} from "./financeiro-projecao";

function contrato(c: Partial<Contrato> & Pick<Contrato, "id" | "nome">): Contrato {
  return {
    valorTotal: 0,
    prazo: "2027-06-25",
    situacao: "em_aberto",
    observacao: "",
    categoria: "",
    valorOrcado: 0,
    ...c,
  };
}

/** Buffet com os pagamentos reais (pago R$ 24.891,44 até outubro de 2026). */
const BUFFET = contrato({ id: "buffet", nome: "Buffet", valorTotal: 52000, categoria: "Buffet & Festa", valorOrcado: 55000 });
const STORYMAKER = contrato({ id: "story", nome: "Storymaker", valorTotal: 600, prazo: "2026-11-30", situacao: "quitado" });
const VESTIDO = contrato({ id: "vestido", nome: "Vestido", situacao: "planejado", prazo: "2027-04-30", categoria: "Trajes & Beleza", valorOrcado: 6000 });
const FOTOGRAFO = contrato({ id: "foto", nome: "Fotógrafo", valorTotal: 8000, prazo: "2027-05-31", categoria: "Foto & Vídeo", valorOrcado: 7000 });

const PAGAMENTOS: Pagamento[] = [
  ["2026-03-01", 7800],
  ["2026-03-01", 3093.31],
  ["2026-04-01", 1600],
  ["2026-05-01", 1748.13],
  ["2026-06-01", 950],
  ["2026-07-01", 3700],
  ["2026-08-01", 1000],
  ["2026-09-01", 3700],
  ["2026-10-01", 1300],
].map(([data, valor], i) => ({
  id: `b${i}`,
  data: data as string,
  contratoId: "buffet",
  tipo: i === 0 ? "entrada" : "parcela",
  valor: valor as number,
  observacao: "",
}));
PAGAMENTOS.push({ id: "s1", data: "2026-05-01", contratoId: "story", tipo: "parcela", valor: 600, observacao: "" });

const resumir = (contratos: Contrato[], hoje: string) => contratos.map((c) => resumirContrato(c, PAGAMENTOS, hoje));
const soma = (valores: number[]) => valores.reduce((t, v) => t + Math.round(v * 100), 0) / 100;

describe("projeção mês a mês dos contratos", () => {
  it("em novembro de 2026 o buffet sai R$ 3.388,57 por mês até junho e termina zerado", () => {
    const c = projetarCronogramaCasamento(resumir([BUFFET, STORYMAKER], "2026-11-05"), "2026-11-05");
    expect(c.meses.map((m) => m.mes)).toEqual([
      "2026-11", "2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06",
    ]);
    expect(c.meses.every((m) => m.totalMes === 3388.57)).toBe(true);
    expect(c.meses.at(-1)).toMatchObject({ saldoDevedorFimMes: 0, acumuladoProjetado: 27108.56 });
    expect(c.meses[0]).toMatchObject({ saldoDevedorFimMes: 23719.99, itens: [{ id: "buffet", nome: "Buffet", valor: 3388.57 }] });
    expect(c).toMatchObject({ totalProjetado: 27108.56, mediaMensal: 3388.57, picoMensal: { mes: "2026-11", valor: 3388.57 } });
  });

  it("o último mês do prazo absorve a diferença de centavos", () => {
    const c = projetarCronogramaCasamento(resumir([BUFFET], "2026-12-01"), "2026-12-01");
    expect(c.meses).toHaveLength(7);
    expect(c.meses.slice(0, 6).every((m) => m.totalMes === 3872.66)).toBe(true);
    expect(c.meses[6].totalMes).toBe(3872.6);
    expect(soma(c.meses.map((m) => m.totalMes))).toBe(27108.56);
    expect(c.meses[6].saldoDevedorFimMes).toBe(0);
  });

  it("itens planejados só entram quando pedidos (pelo valor orçado)", () => {
    const resumos = resumir([BUFFET, VESTIDO], "2026-11-05");
    expect(projetarCronogramaCasamento(resumos, "2026-11-05").totalProjetado).toBe(27108.56);

    const c = projetarCronogramaCasamento(resumos, "2026-11-05", { incluirPlanejados: true });
    expect(c.totalProjetado).toBe(33108.56);
    expect(c.meses[0].totalMes).toBe(4388.57);
    expect(c.meses[0].itens.map((i) => [i.nome, i.valor, i.situacao])).toEqual([
      ["Buffet", 3388.57, "em_aberto"],
      ["Vestido", 1000, "planejado"],
    ]);
    // Depois de abril (prazo do vestido), só o buffet: o degrau.
    expect(c.meses.find((m) => m.mes === "2027-05")!.totalMes).toBe(3388.57);
  });

  it("prazo vencido com saldo: tudo no mês atual", () => {
    const atrasado = contrato({ id: "x", nome: "Convites", valorTotal: 500, prazo: "2026-10-31" });
    const c = projetarCronogramaCasamento(resumir([atrasado], "2026-11-05"), "2026-11-05");
    expect(c.meses).toEqual([
      {
        mes: "2026-11",
        totalMes: 500,
        saldoDevedorFimMes: 0,
        acumuladoProjetado: 500,
        itens: [{ id: "x", nome: "Convites", categoria: "Geral", situacao: "em_aberto", valor: 500 }],
      },
    ]);
  });

  it("sem nada a pagar: cronograma vazio", () => {
    expect(projetarCronogramaCasamento(resumir([STORYMAKER], "2026-11-05"), "2026-11-05")).toEqual({
      meses: [],
      picoMensal: null,
      mediaMensal: 0,
      totalProjetado: 0, pendente: 0,
    });
  });
});

describe("orçamento do casamento", () => {
  const resumos = resumir([BUFFET, STORYMAKER, VESTIDO, FOTOGRAFO], "2026-11-05");

  it("soma orçado, contratado, planejado, pago e a economia frente ao orçado", () => {
    const o = analisarOrcamentoCasamento(resumos, 70000);
    expect(o).toMatchObject({
      teto: 70000,
      totalOrcado: 68600, // 55.000 + 600 (sem orçado, vale o contrato) + 6.000 + 7.000
      totalContratado: 60600,
      totalPlanejadoPendente: 6000,
      totalComprometido: 66600,
      totalPago: 25491.44,
      totalFaltaContratos: 35108.56,
      economiaLiquidaContratos: 2000, // +3.000 no buffet, −1.000 no fotógrafo
      folgaDoTeto: 3400,
    });
  });

  it("sem teto, a folga é contra o total orçado", () => {
    expect(analisarOrcamentoCasamento(resumos, 0).folgaDoTeto).toBe(2000);
  });

  it("agrupa por categoria, do maior comprometido para o menor", () => {
    const { porCategoria } = analisarOrcamentoCasamento(resumos, 0);
    expect(porCategoria.map((c) => c.categoria)).toEqual(["Buffet & Festa", "Foto & Vídeo", "Trajes & Beleza", "Geral"]);
    expect(porCategoria[1]).toEqual({
      categoria: "Foto & Vídeo",
      orcado: 7000,
      contratado: 8000,
      planejado: 0,
      comprometido: 8000,
      pago: 0,
      falta: 8000,
      desvio: -1000,
    });
    expect(porCategoria[2]).toMatchObject({ orcado: 6000, contratado: 0, planejado: 6000, desvio: 0 });
    expect(porCategoria[3]).toMatchObject({ orcado: 600, contratado: 600, pago: 600, falta: 0, desvio: 0 });
  });
});

describe("simulação do casamento", () => {
  const resumos = resumir([BUFFET, STORYMAKER, VESTIDO], "2026-11-05");

  it("sem mudanças, simulado = atual", () => {
    const s = simularFinanceiroCasamento(resumos, "2026-11-05", {});
    expect(s.cronogramaSimulado).toEqual(s.cronogramaAtual);
    expect(s.comparativoMeses.every((m) => m.diferenca === 0)).toBe(true);
    expect(s).toMatchObject({ economiaMediaMensal: 0, reducaoPicoMensal: 0, novoTotalComprometido: 52600 });
  });

  it("abater R$ 5.000 no buffet em dezembro baixa as parcelas seguintes", () => {
    const s = simularFinanceiroCasamento(resumos, "2026-11-05", {
      amortizacoes: [{ contratoId: "buffet", mes: "2026-12", valorExtra: 5000 }],
    });
    const meses = s.cronogramaSimulado.meses;
    expect(meses.find((m) => m.mes === "2026-12")!.totalMes).toBe(8388.57);
    // 15.331,42 em 6 meses: 5 × 2.555,24 e o último com os centavos.
    expect(meses.filter((m) => m.mes >= "2027-01").map((m) => m.totalMes)).toEqual([
      2555.24, 2555.24, 2555.24, 2555.24, 2555.24, 2555.22,
    ]);
    expect(meses.at(-1)!.saldoDevedorFimMes).toBe(0);
    expect(s.cronogramaSimulado.totalProjetado).toBe(27108.56);
    expect(s.amortizacoesAplicadas).toEqual([
      { contratoId: "buffet", nome: "Buffet", mes: "2026-12", valorExtraAplicado: 5000, parcelaAntes: 3388.57, parcelaDepois: 2555.24, mesesSeguintes: 6, pendente: 0 },
    ]);
    expect(s.reducaoPicoMensal).toBe(-5000);
    const dez = s.comparativoMeses.find((m) => m.mes === "2026-12")!;
    const jan = s.comparativoMeses.find((m) => m.mes === "2027-01")!;
    expect(dez).toMatchObject({ atual: 3388.57, simulado: 8388.57, diferenca: 5000, saldoDevedorSimulado: 15331.42 });
    expect(jan.diferenca).toBe(-833.33);
  });

  it("um extra maior que o saldo só quita o contrato", () => {
    const s = simularFinanceiroCasamento(resumos, "2026-11-05", {
      amortizacoes: [{ contratoId: "buffet", mes: "2026-12", valorExtra: 100000 }],
    });
    expect(s.cronogramaSimulado.meses.map((m) => [m.mes, m.totalMes])).toEqual([
      ["2026-11", 3388.57],
      ["2026-12", 23719.99],
    ]);
    expect(s.amortizacoesAplicadas[0]).toMatchObject({ valorExtraAplicado: 20331.42, parcelaDepois: 0 });
    // Nos meses em que só o atual tem parcela, o simulado fica zerado.
    expect(s.comparativoMeses.at(-1)).toMatchObject({ mes: "2027-06", atual: 3388.57, simulado: 0, saldoDevedorSimulado: 0 });
  });

  it("aceita datas completas (AAAA-MM-DD) no extra e na cotação nova: vale o mês", () => {
    const comDatas = simularFinanceiroCasamento(resumos, "2026-11-05", {
      amortizacoes: [{ contratoId: "buffet", mes: "2026-12-20", valorExtra: 5000 }],
      novosContratos: [{ nome: "DJ", valorTotal: 3000, entrada: 600, mesInicio: "2026-12-10", prazo: "2027-03-15" }],
    });
    const comMeses = simularFinanceiroCasamento(resumos, "2026-11-05", {
      amortizacoes: [{ contratoId: "buffet", mes: "2026-12", valorExtra: 5000 }],
      novosContratos: [{ nome: "DJ", valorTotal: 3000, entrada: 600, mesInicio: "2026-12", prazo: "2027-03" }],
    });
    expect(comDatas).toEqual(comMeses);
    expect(comDatas.amortizacoesAplicadas[0]).toMatchObject({ mes: "2026-12", valorExtraAplicado: 5000, parcelaDepois: 2555.24 });
    expect(comDatas.cronogramaSimulado.meses.find((m) => m.mes === "2026-12")!.totalMes).toBe(8988.57); // buffet com o extra + entrada do DJ
  });

  it("nova cotação com entrada e itens planejados entram no cronograma e no comprometido", () => {
    const s = simularFinanceiroCasamento(resumos, "2026-11-05", {
      incluirPlanejados: true,
      novosContratos: [{ nome: "DJ", valorTotal: 3000, entrada: 600, mesInicio: "2026-12", prazo: "2027-03-15", categoria: "Música & Cerimônia" }],
    });
    const dj = (mes: string) => s.cronogramaSimulado.meses.find((m) => m.mes === mes)!.itens.find((i) => i.nome === "DJ")?.valor;
    expect([dj("2026-11"), dj("2026-12"), dj("2027-01"), dj("2027-02"), dj("2027-03"), dj("2027-04")]).toEqual([
      undefined, 600, 800, 800, 800, undefined,
    ]);
    expect(s.cronogramaSimulado.totalProjetado).toBe(27108.56 + 6000 + 3000);
    expect(s.novoTotalComprometido).toBe(52600 + 6000 + 3000);
    expect(s.economiaMediaMensal).toBeLessThan(0); // a média mensal sobe
    expect(s.cronogramaAtual.totalProjetado).toBe(27108.56);
  });
});

describe("simulação pelo valor total do mês", () => {
  const simular = (mes: string, valorExtra: number) =>
    simularFinanceiroCasamento(resumir([BUFFET], "2026-11-05"), "2026-11-05", {
      amortizacoes: [{ contratoId: "buffet", mes, valorExtra, modo: "total" }],
    });
  const total = (s: ReturnType<typeof simular>) => soma(s.cronogramaSimulado.meses.map((m) => m.totalMes));
  const no = (s: ReturnType<typeof simular>, mes: string) => s.cronogramaSimulado.meses.find((m) => m.mes === mes)?.totalMes;

  it("o valor é o pagamento do mês, maior ou menor que a parcela, sem somar", () => {
    for (const [valor, maior] of [[5000, false], [1000, true]] as const) {
      const s = simular("2026-12", valor);
      expect(no(s, "2026-12")).toBe(valor);
      expect(s.amortizacoesAplicadas[0].parcelaDepois > s.amortizacoesAplicadas[0].parcelaAntes).toBe(maior);
      expect(total(s)).toBe(s.cronogramaAtual.totalProjetado);
    }
  });

  it("não passa do saldo devedor; no último mês o que falta continua pendente", () => {
    const cheio = simular("2026-12", 100000);
    expect(total(cheio)).toBe(cheio.cronogramaAtual.totalProjetado);
    expect(cheio.amortizacoesAplicadas[0].parcelaDepois).toBe(0);
  });

  it("no último mês a sobra fica pendente, sem parcela depois do prazo", () => {
    const fim = simular("2027-06", 100);
    const sim = fim.cronogramaSimulado;
    const devido = no(simular("2027-06", 100000), "2027-06")!;
    expect(no(fim, "2027-06")).toBe(100);
    expect(sim.meses.at(-1)!.mes).toBe("2027-06");
    expect(sim.pendente).toBe(soma([devido, -100]));
    expect(sim.totalProjetado).toBe(fim.cronogramaAtual.totalProjetado);
    expect(sim.meses.at(-1)!.saldoDevedorFimMes).toBe(sim.pendente);
    expect(fim.amortizacoesAplicadas[0]).toMatchObject({ mesesSeguintes: 0, parcelaDepois: 0, pendente: sim.pendente });
  });

  it("dois lançamentos no último mês não somem com a sobra; mês depois do prazo não muda nada", () => {
    const dois = simularFinanceiroCasamento(resumir([BUFFET], "2026-11-05"), "2026-11-05", {
      amortizacoes: [100, 50].map((valorExtra) => ({ contratoId: "buffet", mes: "2027-06", valorExtra })),
    });
    expect(total(dois) * 100 + dois.cronogramaSimulado.pendente * 100).toBeCloseTo(dois.cronogramaAtual.totalProjetado * 100);
    const depois = simular("2027-07", 100);
    expect(depois.cronogramaSimulado).toEqual(depois.cronogramaAtual);
  });
});
