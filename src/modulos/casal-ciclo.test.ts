import { describe, expect, it } from "vitest";
import { calcularDias, type ContaFixaCalculo, type DadosCalculo, type LancamentoCalculo, type MovimentoCalculo } from "./casal-calculo";
import { analisarCiclo, avaliarAporte, melhorDiaParaGuardar, proximaEntrada } from "./casal-ciclo";

// Sem categorias de diário: o saldo só muda com contas fixas, lançamentos e aportes (contas fáceis de seguir).
const fixo = (id: string, tipo: "entrada" | "saida", valor: number, dia: number): ContaFixaCalculo => ({
  id, descricao: id, tipo, valor, dia, inicio: "2026-01", fim: "",
});
const SALARIO = fixo("salario", "entrada", 6000, 15);
const ALUGUEL = fixo("aluguel", "saida", 2000, 10);
const CARTAO = fixo("cartao", "saida", 1500, 13);

let n = 0;
const confirmar = (f: ContaFixaCalculo, data: string): LancamentoCalculo => ({
  id: `l${++n}`, data, tipo: f.tipo, valor: f.valor, categoriaId: "x", descricao: f.descricao, fixoId: f.id,
});

function ciclo(o: {
  hoje?: string;
  fixos?: ContaFixaCalculo[];
  lancamentos?: LancamentoCalculo[];
  movimentos?: MovimentoCalculo[];
  reserva?: number;
  marcoId?: string;
  saldoInicial?: number;
  ate?: string;
}) {
  const dados: DadosCalculo = {
    saldoInicial: o.saldoInicial ?? 5000,
    dataInicial: "2026-11-01",
    categorias: [],
    lancamentos: o.lancamentos ?? [confirmar(ALUGUEL, "2026-11-10")],
    fixos: o.fixos ?? [SALARIO, ALUGUEL, CARTAO],
    movimentos: o.movimentos ?? [],
    hoje: o.hoje ?? "2026-11-12",
    ate: o.ate ?? "2027-01-31",
  };
  return analisarCiclo({ ...dados, dias: calcularDias(dados).dias, reserva: o.reserva ?? 500, marcoId: o.marcoId });
}

describe("ciclo de investimento", () => {
  it("vai de hoje até a véspera da próxima entrada e acha o dia mais baixo", () => {
    // 5.000 − aluguel 2.000 (dia 10) = 3.000; cartão 1.500 no dia 13 → 1.500; salário no dia 15.
    const c = ciclo({});
    expect(c.situacao).toBe("ok");
    expect(c.proximaEntrada).toMatchObject({ data: "2026-11-15", fixoId: "salario" });
    expect(c.fim).toBe("2026-11-14");
    expect(c.dias.map((d) => d.data)).toEqual(["2026-11-12", "2026-11-13", "2026-11-14"]);
    expect(c.menorSaldo).toEqual({ data: "2026-11-13", saldo: 1500 });
  });

  it("sugestão = menor saldo − reserva, e o saldo no fim do ciclo investindo", () => {
    const c = ciclo({ reserva: 500 });
    expect(c.folga).toBe(1000);
    expect(c.sugestao).toBe(1000);
    expect(c.saldoFimCiclo).toBe(1500);
    expect(c.saldoFimCicloInvestindo).toBe(500);
  });

  it("reserva zero (padrão) sugere o menor saldo inteiro, em reais inteiros, nunca acima", () => {
    const c = ciclo({ reserva: 0, saldoInicial: 5000.99 });
    expect(c.menorSaldo?.saldo).toBe(1500.99);
    expect(c.sugestao).toBe(1500);
  });

  it("reserva maior que o menor saldo: sem folga, não sugere nada", () => {
    const c = ciclo({ reserva: 2000 });
    expect(c.folga).toBe(-500);
    expect(c.sugestao).toBe(0);
    expect(c.saldoFimCicloInvestindo).toBe(c.saldoFimCiclo);
  });

  it("saldo já negativo no ciclo: aponta o dia e não sugere investir", () => {
    const c = ciclo({ fixos: [SALARIO, ALUGUEL, fixo("cartao", "saida", 4000, 13)], reserva: 0 });
    expect(c.menorSaldo).toEqual({ data: "2026-11-13", saldo: -1000 });
    expect(c.primeiroNegativo).toBe("2026-11-13");
    expect(c.sugestao).toBe(0);
  });

  it("atravessa a virada do ano", () => {
    const c = ciclo({ hoje: "2026-12-20", fixos: [fixo("salario", "entrada", 6000, 5)], lancamentos: [] });
    expect(c.proximaEntrada?.data).toBe("2027-01-05");
    expect(c.fim).toBe("2027-01-04");
    expect(c.dias).toHaveLength(16);
  });

  it("aporte já feito no ciclo entra na projeção e não é recomendado de novo", () => {
    const c = ciclo({ movimentos: [{ data: "2026-11-11", tipo: "aporte", valor: 800 }], reserva: 500 });
    expect(c.menorSaldo?.saldo).toBe(700);
    expect(c.sugestao).toBe(200);
    expect(c.guardadoNoCiclo).toBe(800);
  });

  it("guardado no ciclo conta só desde a entrada anterior (aportes − resgates)", () => {
    const c = ciclo({
      hoje: "2026-11-20",
      lancamentos: [confirmar(ALUGUEL, "2026-11-10"), confirmar(SALARIO, "2026-11-15")],
      movimentos: [
        { data: "2026-11-05", tipo: "aporte", valor: 300 }, // ciclo anterior
        { data: "2026-11-16", tipo: "aporte", valor: 1000 },
        { data: "2026-11-18", tipo: "resgate", valor: 200 },
      ],
    });
    expect(c.proximaEntrada?.data).toBe("2026-12-15");
    expect(c.guardadoNoCiclo).toBe(800);
  });

  it("com várias entradas, o marco escolhido define o ciclo", () => {
    const vale = fixo("vale", "entrada", 300, 13);
    expect(ciclo({ fixos: [SALARIO, ALUGUEL, vale] }).fim).toBe("2026-11-12");
    const c = ciclo({ fixos: [SALARIO, ALUGUEL, vale], marcoId: "salario" });
    expect(c.fim).toBe("2026-11-14");
    expect(c.marcoIgnorado).toBe(false);
  });

  it("marco que não existe mais: usa qualquer entrada fixa e avisa", () => {
    const c = ciclo({ marcoId: "apagado" });
    expect(c.marcoIgnorado).toBe(true);
    expect(c.proximaEntrada?.fixoId).toBe("salario");
  });

  it("salário do mês já recebido (ou pendente) não fecha o ciclo: vale o do mês que vem", () => {
    const recebido = [confirmar(ALUGUEL, "2026-11-10"), confirmar(SALARIO, "2026-11-14")];
    expect(proximaEntrada([SALARIO], recebido, "2026-11-14")?.data).toBe("2026-12-15");
    // Dia 15 passou sem confirmar: a projeção já conta com ele hoje; o próximo é dezembro.
    expect(proximaEntrada([SALARIO], [], "2026-11-16")?.data).toBe("2026-12-15");
  });

  it("entrada que acabou (fim no passado) não conta", () => {
    expect(proximaEntrada([{ ...SALARIO, fim: "2026-10" }], [], "2026-11-12")).toBeNull();
  });

  it("sem entrada fixa cadastrada: avisa em vez de inventar data", () => {
    const c = ciclo({ fixos: [ALUGUEL, CARTAO] });
    expect(c.situacao).toBe("sem-entrada");
    expect(c.proximaEntrada).toBeNull();
    expect(c.sugestao).toBe(0);
  });

  it("projeção que não cobre o ciclo (dados incompletos): não recomenda", () => {
    expect(ciclo({ ate: "2026-11-13" }).situacao).toBe("sem-projecao");
    const semDias = analisarCiclo({ dias: [], fixos: [SALARIO], lancamentos: [], movimentos: [], hoje: "2026-11-12", reserva: 0 });
    expect(semDias.situacao).toBe("sem-projecao");
  });

  it("reserva inválida ou negativa vira zero", () => {
    expect(ciclo({ reserva: -100 }).reserva).toBe(0);
    expect(ciclo({ reserva: Number.NaN }).reserva).toBe(0);
  });
});

describe("guardar num dia escolhido", () => {
  const dados: DadosCalculo = {
    saldoInicial: 5000, dataInicial: "2026-11-01", categorias: [],
    lancamentos: [confirmar(ALUGUEL, "2026-11-10")], fixos: [SALARIO, ALUGUEL, CARTAO],
    movimentos: [], hoje: "2026-11-12", ate: "2027-01-31",
  };
  const dias = calcularDias(dados).dias;
  const em = (quando: string) => analisarCiclo({ ...dados, dias, hoje: quando, reserva: 500 });

  it("no dia do salário: ciclo até a véspera do salário seguinte, já com o salário", () => {
    // 15/11: 1.500 + 6.000 = 7.500; depois aluguel (10/12) −2.000 → 5.500; cartão (13/12) −1.500 → 4.000.
    const c = em("2026-11-15");
    expect(c.fim).toBe("2026-12-14");
    expect(c.proximaEntrada?.data).toBe("2026-12-15");
    expect(c.menorSaldo).toEqual({ data: "2026-12-13", saldo: 4000 });
    expect(c.sugestao).toBe(3500);
  });

  it("no meio do ciclo: os dias antes não contam (o dinheiro ainda está na conta)", () => {
    // 14/11: só sobra o próprio dia 14 no ciclo (saldo 1.500).
    const c = em("2026-11-14");
    expect(c.dias.map((d) => d.data)).toEqual(["2026-11-14"]);
    expect(c.sugestao).toBe(1000);
  });
});

describe("dica de quando guardar", () => {
  const dados: DadosCalculo = {
    saldoInicial: 5000, dataInicial: "2026-11-01", categorias: [],
    lancamentos: [confirmar(ALUGUEL, "2026-11-10")], fixos: [SALARIO, ALUGUEL, CARTAO],
    movimentos: [], hoje: "2026-11-12", ate: "2027-01-31",
  };
  const dc = { ...dados, dias: calcularDias(dados).dias, reserva: 500 };

  it("aponta o dia do salário, quando dá para guardar mais", () => {
    const d = melhorDiaParaGuardar(dc, "2026-11-12")!;
    expect(d.melhor.data).toBe("2026-11-15");
    expect(d.melhor.sugestao).toBe(3500);
    expect(d.hoje).toBe(1000);
    expect(d.ehDiaDeEntrada).toBe(true);
    // Não procura além da próxima entrada (esperar mais sempre acumularia e pareceria melhor).
    expect(d.melhor.data <= "2026-11-15").toBe(true);
  });

  it("sem folga em nenhum dia: sem dica", () => {
    expect(melhorDiaParaGuardar({ ...dc, reserva: 100000 }, "2026-11-12")).toBeNull();
    expect(melhorDiaParaGuardar({ ...dc, dias: [] }, "2026-11-12")).toBeNull();
  });
});

describe("e se eu investir X?", () => {
  const c = ciclo({ reserva: 500 }); // menor 1.500 no dia 13

  it("dentro da sugestão: tudo certo", () => {
    expect(avaliarAporte(c, 1000)).toMatchObject({ noCiclo: true, primeiroNegativo: null, abaixoDaReserva: false });
  });

  it("acima da sugestão: fica abaixo da reserva, mas não negativo", () => {
    const a = avaliarAporte(c, 1200);
    expect(a.menorDepois).toEqual({ data: "2026-11-13", saldo: 300 });
    expect(a.abaixoDaReserva).toBe(true);
    expect(a.primeiroNegativo).toBeNull();
  });

  it("valor que deixa o saldo negativo: aponta o dia", () => {
    expect(avaliarAporte(c, 1600).primeiroNegativo).toBe("2026-11-13");
  });

  it("aporte no meio do ciclo só afeta os dias seguintes", () => {
    const a = avaliarAporte(c, 1600, "2026-11-14");
    expect(a.primeiroNegativo).toBe("2026-11-14");
    expect(a.menorDepois).toEqual({ data: "2026-11-14", saldo: -100 });
  });

  it("aporte depois do ciclo não é avaliado aqui", () => {
    expect(avaliarAporte(c, 99999, "2026-11-20").noCiclo).toBe(false);
  });
});
