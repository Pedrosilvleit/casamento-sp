import { describe, expect, it } from "vitest";
import {
  dataParaIso,
  formatarData,
  formatarReais,
  hojeIso,
  lerValor,
  normalizarTexto,
  valorParaPlanilha,
} from "./formato";

describe("formatarReais", () => {
  it("usa o padrão brasileiro", () => {
    expect(formatarReais(1234.5)).toBe("R$ 1.234,50");
    expect(formatarReais(27108.56)).toBe("R$ 27.108,56");
    expect(formatarReais(52000)).toBe("R$ 52.000,00");
    expect(formatarReais(0)).toBe("R$ 0,00");
    expect(formatarReais(90)).toBe("R$ 90,00");
    expect(formatarReais(1000000)).toBe("R$ 1.000.000,00");
  });

  it("mostra valores negativos com sinal", () => {
    expect(formatarReais(-10)).toBe("-R$ 10,00");
  });

  it("arredonda para o centavo", () => {
    expect(formatarReais(3388.565)).toBe("R$ 3.388,57");
  });
});

describe("lerValor", () => {
  it("entende os formatos que podem aparecer na planilha", () => {
    expect(lerValor("52000.00")).toBe(52000);
    expect(lerValor("3093.31")).toBe(3093.31);
    expect(lerValor("3093,31")).toBe(3093.31);
    expect(lerValor("R$ 5.043,31")).toBe(5043.31);
    expect(lerValor("")).toBe(0);
  });

  it("recusa texto que não é número", () => {
    expect(() => lerValor("abc")).toThrow();
  });

  it("volta ao mesmo número depois de gravado", () => {
    expect(lerValor(valorParaPlanilha(27108.56))).toBe(27108.56);
  });
});

describe("datas", () => {
  it("converte ISO em DD/MM/AAAA e vice-versa", () => {
    expect(formatarData("2027-06-25")).toBe("25/06/2027");
    expect(formatarData("")).toBe("");
    expect(dataParaIso("25/06/2027")).toBe("2027-06-25");
    expect(dataParaIso("1/3/2026")).toBe("2026-03-01");
  });

  it("calcula hoje no fuso de São Paulo", () => {
    // 02:00 UTC de 6/11 ainda é 5/11 em São Paulo (UTC-3)
    expect(hojeIso(new Date("2026-11-06T02:00:00Z"))).toBe("2026-11-05");
  });
});

describe("normalizarTexto", () => {
  it("ignora acentos, maiúsculas e espaços sobrando", () => {
    expect(normalizarTexto("  Patrícia   Medeiros ")).toBe("patricia medeiros");
    expect(normalizarTexto("JOSÉ CARLOS")).toBe(normalizarTexto("jose carlos"));
  });
});
