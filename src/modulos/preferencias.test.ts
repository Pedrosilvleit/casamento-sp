import { describe, expect, it } from "vitest";
import { BLOCOS_INICIO, ordenarBlocos } from "./preferencias";

describe("ordem dos widgets do Início", () => {
  it("sem ordem salva, vale a padrão", () => {
    expect(ordenarBlocos(undefined)).toEqual([...BLOCOS_INICIO]);
    expect(ordenarBlocos("")).toEqual([...BLOCOS_INICIO]);
  });

  it("respeita a ordem salva e ignora o que não existe ou repete", () => {
    const salvo = ["avisos", "lixo", "contagem", "avisos", ...BLOCOS_INICIO.filter((b) => b !== "avisos" && b !== "contagem")].join(",");
    const ordem = ordenarBlocos(salvo);
    expect(ordem.slice(0, 2)).toEqual(["avisos", "contagem"]);
    expect(ordem).toHaveLength(BLOCOS_INICIO.length);
    expect(new Set(ordem).size).toBe(BLOCOS_INICIO.length);
  });

  it("widget novo, que não estava na ordem salva, entra na posição padrão", () => {
    // ordem salva antes de existir a "Agenda da semana" (2ª posição padrão)
    const antiga = BLOCOS_INICIO.filter((b) => b !== "agenda_semana").reverse();
    const ordem = ordenarBlocos(antiga.join(","));
    expect(ordem.indexOf("agenda_semana")).toBe(BLOCOS_INICIO.indexOf("agenda_semana"));
    expect(ordem.filter((b) => b !== "agenda_semana")).toEqual(antiga);
  });
});
