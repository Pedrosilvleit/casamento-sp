import { describe, expect, it } from "vitest";
import {
  arredondarDiario,
  calcularDias,
  dataDoFixo,
  diarioDoMes,
  expandirPlano,
  faixaDoSaldo,
  projetarRendimento,
  resumirMeses,
  saldoInvestimento,
  simular,
  type CategoriaCalculo,
  type DadosCalculo,
  type LancamentoCalculo,
} from "./casal-calculo";

const CATEGORIAS: CategoriaCalculo[] = [
  { id: "sal", tipo: "entrada", diario: false, mediaMensal: 0 },
  { id: "conta", tipo: "saida", diario: false, mediaMensal: 0 },
  { id: "comida", tipo: "saida", diario: true, mediaMensal: 1550 },
  { id: "gasolina", tipo: "saida", diario: true, mediaMensal: 775 },
];

let n = 0;
const lanc = (data: string, tipo: "entrada" | "saida", valor: number, categoriaId: string, fixoId = ""): LancamentoCalculo => ({
  id: `l${++n}`, data, tipo, valor, categoriaId, descricao: `${categoriaId} ${valor}`, fixoId,
});

const base = (extra: Partial<DadosCalculo> = {}): DadosCalculo => ({
  saldoInicial: 0,
  dataInicial: "2026-07-01",
  categorias: CATEGORIAS,
  lancamentos: [],
  fixos: [],
  movimentos: [],
  hoje: "2026-07-01",
  ate: "2026-07-31",
  ...extra,
});

describe("igual à planilha do Pedro (julho de 2026)", () => {
  // Diário de R$ 75 (2.325 ÷ 31), saldo vindo de junho e as contas de julho já lançadas.
  const dados = base({
    saldoInicial: 2517.89,
    hoje: "2026-06-30", // o mês ainda não começou: todo diário é planejado
    lancamentos: [
      lanc("2026-07-02", "saida", 458.74, "conta"),
      lanc("2026-07-10", "saida", 54.25, "conta"),
      lanc("2026-07-20", "entrada", 2300, "sal"),
      lanc("2026-07-20", "saida", 287.25, "conta"),
      lanc("2026-07-30", "entrada", 2500, "sal"),
      lanc("2026-07-30", "saida", 2806.66, "conta"),
    ],
  });

  it("saldo do dia = ontem + entrada − (saída + diário), com os mesmos números da planilha", () => {
    const { dias } = calcularDias(dados);
    const saldo = (dia: number) => dias[dia - 1].saldo;
    expect(dias[0].diario).toBe(75);
    expect(saldo(1)).toBe(2442.89);
    expect(saldo(2)).toBe(1909.15);
    expect(saldo(20)).toBe(2517.65);
    expect(saldo(30)).toBe(1460.99);
    expect(saldo(31)).toBe(1385.99);
  });

  it("resumo do mês: entradas, saídas, diário, saída total e performance", () => {
    const [julho] = resumirMeses(calcularDias(dados).dias);
    expect(julho).toMatchObject({
      mes: "2026-07",
      entradas: 4800,
      saidas: 3606.9,
      diario: 2325,
      saidaTotal: 5931.9,
      performance: -1131.9,
      saldoFinal: 1385.99,
      faixa: "bom",
    });
  });
});

describe("cores do saldo (as mesmas da planilha)", () => {
  it("separa nas 5 faixas", () => {
    expect([-501, -500, -0.01, 0, 1000, 1000.01, 2000, 2000.01].map(faixaDoSaldo)).toEqual([
      "muito-negativo", "negativo", "negativo", "atencao", "atencao", "bom", "bom", "otimo",
    ]);
  });
});

describe("diário", () => {
  it("soma das médias das categorias do diário ÷ dias do mês, para cima de R$ 5 em R$ 5", () => {
    expect(arredondarDiario(72.3)).toBe(75);
    expect(arredondarDiario(75)).toBe(75);
    expect(arredondarDiario(0)).toBe(0);
    expect(diarioDoMes(2325, "2026-07")).toBe(75); // 31 dias
    expect(diarioDoMes(2325, "2026-06")).toBe(80); // 30 dias: 77,50 → 80
  });

  it("dia que passou sem lançamento conta zero; o que sobra é dividido pelos dias que faltam", () => {
    const r = calcularDias(base({
      hoje: "2026-07-10",
      lancamentos: [lanc("2026-07-03", "saida", 200, "comida"), lanc("2026-07-05", "saida", 100, "gasolina")],
    }));
    const dia = (d: number) => r.dias[d - 1];
    expect(dia(1)).toMatchObject({ diario: 0, tipoDiario: "real" });
    expect(dia(3)).toMatchObject({ diario: 200, tipoDiario: "real" });
    // orçamento 2.325 − 300 gastos = 2.025 para 22 dias (10 a 31) = 92,04 por dia
    expect(r.diario).toMatchObject({ porDia: 75, orcamento: 2325, gastoAteOntem: 300, disponivelPorDia: 92.04, diasRestantes: 22, restaHoje: 92.04 });
    expect(dia(10)).toMatchObject({ diario: 92.04, tipoDiario: "planejado" });
    expect(dia(31)).toMatchObject({ diario: 92.04, tipoDiario: "planejado" });
  });

  it("gastou mais que o disponível hoje: conta o real, e os próximos dias ficam com menos", () => {
    const r = calcularDias(base({ hoje: "2026-07-30", lancamentos: [lanc("2026-07-30", "saida", 2400, "comida")] }));
    // orçamento 2.325 para 2 dias; hoje gastou 2.400 → amanhã sobra 0
    expect(r.dias[29]).toMatchObject({ diario: 2400, tipoDiario: "real" });
    expect(r.dias[30].diario).toBe(0);
    expect(r.diario.restaHoje).toBe(0);
  });

  it("estourou o orçamento antes: não sobra diário para os próximos dias", () => {
    const r = calcularDias(base({ hoje: "2026-07-20", lancamentos: [lanc("2026-07-02", "saida", 3000, "comida")] }));
    expect(r.diario.disponivelPorDia).toBe(0);
    expect(r.dias[25].diario).toBe(0);
  });

  it("meses futuros usam o diário planejado de cada mês", () => {
    const r = calcularDias(base({ hoje: "2026-07-31", ate: "2026-08-31" }));
    expect(r.dias.find((d) => d.data === "2026-08-15")).toMatchObject({ diario: 75, tipoDiario: "planejado" });
  });
});

describe("contas fixas", () => {
  const salario = { id: "f1", descricao: "Salário", tipo: "entrada" as const, valor: 2300, dia: 20, inicio: "2026-07", fim: "" };
  const aluguel = { id: "f2", descricao: "Aluguel", tipo: "saida" as const, valor: 1500, dia: 31, inicio: "2026-07", fim: "2026-08" };

  it("dia 31 cai no último dia em meses curtos", () => {
    expect(dataDoFixo({ dia: 31 }, "2026-09")).toBe("2026-09-30");
    expect(dataDoFixo({ dia: 31 }, "2027-02")).toBe("2027-02-28");
  });

  it("entram na projeção dos dias futuros até o mês final", () => {
    const r = calcularDias(base({ hoje: "2026-07-01", ate: "2026-09-30", fixos: [salario, aluguel], categorias: [] }));
    const em = (data: string) => r.dias.find((d) => d.data === data)!;
    expect(em("2026-07-20").entradas).toBe(2300);
    expect(em("2026-08-31").saidas).toBe(1500);
    expect(em("2026-09-30").saidas).toBe(0); // aluguel terminou em agosto
    expect(em("2026-09-20").entradas).toBe(2300);
  });

  it("conta fixa de dia que já passou e não foi lançada fica pendente e entra na projeção hoje", () => {
    const r = calcularDias(base({ hoje: "2026-07-25", fixos: [salario], categorias: [] }));
    expect(r.pendentes).toEqual([{ fixoId: "f1", descricao: "Salário", tipo: "entrada", valor: 2300, data: "2026-07-20" }]);
    expect(r.dias[19].entradas).toBe(0); // no dia 20 não entrou de verdade
    expect(r.dias[24]).toMatchObject({ entradas: 2300 }); // mas é esperada: conta hoje (dia 25)
    expect(r.dias[24].itens[0]).toMatchObject({ descricao: "Salário (pendente)", previsto: true });
  });

  it("confirmada com um lançamento, sai das pendentes e não é contada duas vezes", () => {
    const r = calcularDias(base({
      hoje: "2026-07-25",
      fixos: [salario],
      categorias: [],
      lancamentos: [lanc("2026-07-21", "entrada", 2350, "sal", "f1")],
    }));
    expect(r.pendentes).toEqual([]);
    expect(r.dias[20].entradas).toBe(2350);
    expect(r.dias.reduce((t, d) => t + d.entradas, 0)).toBe(2350);
  });

  it("paga adiantado no mês: não projeta de novo no dia previsto", () => {
    const r = calcularDias(base({ hoje: "2026-07-05", fixos: [salario], categorias: [], lancamentos: [lanc("2026-07-04", "entrada", 2300, "sal", "f1")] }));
    expect(r.dias[19].entradas).toBe(0);
  });
});

describe("investimentos", () => {
  it("aporte sai do saldo e resgate volta, no mesmo dia; guardado e % por mês", () => {
    const movimentos = [
      { data: "2026-07-05", tipo: "aporte" as const, valor: 500 },
      { data: "2026-07-25", tipo: "resgate" as const, valor: 100 },
      { data: "2026-07-26", tipo: "saldo" as const, valor: 9999 },
    ];
    const r = calcularDias(base({ saldoInicial: 1000, hoje: "2026-07-31", categorias: [], movimentos, lancamentos: [lanc("2026-07-20", "entrada", 2000, "sal")] }));
    expect(r.dias[4].saldo).toBe(500);
    expect(r.dias[30].saldo).toBe(2600); // 1.000 − 500 + 2.000 + 100
    const [julho] = resumirMeses(r.dias, movimentos);
    expect(julho).toMatchObject({ guardado: 400, percentualGuardado: 0.2 });
  });

  it("saldo do investimento parte da última atualização", () => {
    expect(saldoInvestimento([
      { data: "2026-01-01", tipo: "aporte", valor: 1000 },
      { data: "2026-03-01", tipo: "saldo", valor: 1080 },
      { data: "2026-04-01", tipo: "aporte", valor: 200 },
      { data: "2026-05-01", tipo: "resgate", valor: 50 },
    ])).toBe(1230);
    expect(projetarRendimento(1000, 1, 12)).toBe(1126.83);
  });
});

describe("simulação", () => {
  it("diário de R$ 50 em vez de R$ 75 num mês de 31 dias sobra R$ 775", () => {
    const dados = base({ saldoInicial: 5000, hoje: "2026-07-31", ate: "2026-08-31", lancamentos: [lanc("2026-07-01", "saida", 2325, "comida")] });
    expect(simular(dados, [], { diarioPorDia: 50 }).diferencaFinal).toBe(25 * 31);
  });

  it("parcelado divide o total e a última parcela leva os centavos; mensal repete o valor", () => {
    expect(expandirPlano([{ descricao: "Sofá", tipo: "saida", valor: 1000, inicio: "2026-08-31", forma: "parcelado", vezes: 3 }])).toEqual([
      { data: "2026-08-31", tipo: "saida", valor: 333.33, descricao: "Sofá (1/3)" },
      { data: "2026-09-30", tipo: "saida", valor: 333.33, descricao: "Sofá (2/3)" },
      { data: "2026-10-31", tipo: "saida", valor: 333.34, descricao: "Sofá (3/3)" },
    ]);
    expect(expandirPlano([{ descricao: "Academia", tipo: "saida", valor: 100, inicio: "2026-08-05", forma: "mensal", vezes: 2 }]).map((i) => i.data)).toEqual([
      "2026-08-05", "2026-09-05",
    ]);
  });

  it("compara sem e com o plano e diz quando fica negativo", () => {
    const dados = base({ saldoInicial: 1000, hoje: "2026-07-01", ate: "2026-09-30", categorias: [] });
    const r = simular(dados, [{ descricao: "Viagem", tipo: "saida", valor: 1600, inicio: "2026-08-10", forma: "unico", vezes: 1 }]);
    expect(r.base.map((m) => m.saldoFinal)).toEqual([1000, 1000, 1000]);
    expect(r.comPlano.map((m) => m.saldoFinal)).toEqual([1000, -600, -600]);
    expect(r.primeiroNegativo).toBe("2026-08-10");
    expect(r.menorSaldo).toEqual({ valor: -600, data: "2026-08-10" });
    expect(r.faixa).toBe("muito-negativo");
    expect(r.diferencaFinal).toBe(-1600);
  });

  it("dá para simular um diário diferente", () => {
    const dados = base({ saldoInicial: 5000, hoje: "2026-07-31", ate: "2026-08-31" });
    const r = simular(dados, [], { diarioPorDia: 0 });
    // Em 31/07 nada foi gasto no mês: o diário que sobrou de julho inteiro (2.325) cai no último dia.
    // Sem diário, sobram julho e agosto inteiros.
    expect(r.diferencaFinal).toBe(75 * 31 * 2);
  });
});
