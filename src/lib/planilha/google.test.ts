import { describe, expect, it } from "vitest";
import { contratoAcessoPlanilha } from "./contrato";
import { PlanilhaGoogle, type Transporte } from "./google";
import type { DefinicaoAba } from "./tipos";

/**
 * Um "Google Planilhas" falso, em memória, que entende as chamadas da API usadas pelo app.
 * Permite testar a PlanilhaGoogle (lote, memória, novas tentativas) sem gastar a cota real.
 */
function googleFalso(abasIniciais: Record<string, string[][]> = {}) {
  const abas = new Map<string, { id: number; linhas: string[][] }>();
  let proximoId = 1;
  for (const [nome, linhas] of Object.entries(abasIniciais)) abas.set(nome, { id: proximoId++, linhas: linhas.map((l) => [...l]) });
  const chamadas: string[] = [];
  let falhasLimite = 0;

  const faixa = (texto: string) => {
    const m = /^'((?:[^']|'')*)'!(.*)$/.exec(decodeURIComponent(texto));
    if (!m) throw new Error(`faixa inválida: ${texto}`);
    const nome = m[1].replace(/''/g, "'");
    const aba = abas.get(nome);
    if (!aba) throw Object.assign(new Error(`Unable to parse range: ${nome}`), { status: 400 });
    return { nome, aba, celulas: m[2] };
  };

  const transporte: Transporte = async (url, metodo, corpo) => {
    const caminho = url.replace(/^https:\/\/sheets\.googleapis\.com\/v4\/spreadsheets\/[^/?:]+/, "");
    chamadas.push(`${metodo} ${caminho.split("?")[0].replace(/\/values\/[^:]+/, "/values/…")}`);
    if (falhasLimite > 0) {
      falhasLimite--;
      throw Object.assign(new Error("Quota exceeded"), { response: { status: 429 } });
    }
    const corpoAny = corpo as Record<string, any>;
    if (metodo === "GET" && caminho.startsWith("?fields=sheets")) {
      return { sheets: [...abas].map(([title, a]) => ({ properties: { title, sheetId: a.id } })) };
    }
    if (metodo === "GET" && caminho.startsWith("/values:batchGet")) {
      const faixas = new URLSearchParams(caminho.split("?")[1]).getAll("ranges");
      return { valueRanges: faixas.map((f) => ({ values: faixa(encodeURIComponent(f)).aba.linhas.map((l) => [...l]) })) };
    }
    if (metodo === "GET" && caminho.startsWith("/values/")) {
      const { aba } = faixa(caminho.slice(8).split("?")[0]);
      return aba.linhas.length ? { values: aba.linhas.map((l) => [...l]) } : {};
    }
    if (metodo === "POST" && caminho.includes(":append")) {
      const { aba } = faixa(caminho.slice(8).split(":append")[0]);
      for (const l of corpoAny.values) aba.linhas.push([...l]);
      return {};
    }
    if (metodo === "POST" && caminho === "/values:batchUpdate") {
      for (const d of corpoAny.data) {
        const { aba, celulas } = faixa(encodeURIComponent(d.range));
        aba.linhas[Number(/A(\d+)/.exec(celulas)![1]) - 1] = [...d.values[0]];
      }
      return {};
    }
    if (metodo === "PUT" && caminho.startsWith("/values/")) {
      const { aba } = faixa(caminho.slice(8).split("?")[0]);
      aba.linhas[0] = [...corpoAny.values[0]];
      return {};
    }
    if (metodo === "POST" && caminho === ":batchUpdate") {
      for (const r of corpoAny.requests) {
        if (r.addSheet) {
          const nome = r.addSheet.properties.title;
          if ([...abas.keys()].some((n) => n.toLowerCase() === nome.toLowerCase())) {
            throw new Error(`Invalid requests[0].addSheet: A sheet with the name "${nome}" already exists.`);
          }
          abas.set(nome, { id: proximoId++, linhas: [] });
        } else if (r.deleteDimension) {
          const { sheetId, startIndex, endIndex } = r.deleteDimension.range;
          const aba = [...abas.values()].find((a) => a.id === sheetId)!;
          aba.linhas.splice(startIndex, endIndex - startIndex);
        } else if (r.deleteSheet) {
          for (const [n, a] of abas) if (a.id === r.deleteSheet.sheetId) abas.delete(n);
        }
      }
      return {};
    }
    throw new Error(`chamada não esperada: ${metodo} ${caminho}`);
  };

  return {
    transporte,
    chamadas,
    abas,
    limitarProximas(n: number) {
      falhasLimite = n;
    },
  };
}

const criar = (g: ReturnType<typeof googleFalso>, extra = {}) =>
  new PlanilhaGoogle("planilha", { email: "x", chavePrivada: "x" }, { transporte: g.transporte, dormir: async () => {}, ...extra });

// O mesmo contrato da planilha em memória, agora contra o código do Google.
contratoAcessoPlanilha("Google (falso)", (abas) => criar(googleFalso(abas)));

const aba = (nome: string): DefinicaoAba => ({ nome, colunas: ["id", "nome"] });

describe("Google: aba nova criada por dois acessos ao mesmo tempo", () => {
  it("duas leituras simultâneas de uma aba que não existe criam uma vez só, sem erro", async () => {
    const g = googleFalso({});
    const p = criar(g);
    const [a, b] = await Promise.all([p.listar(aba("Medicação")), p.listar(aba("Medicação"))]);
    expect(a).toEqual([]);
    expect(b).toEqual([]);
    expect(g.chamadas.filter((c) => c === "POST :batchUpdate")).toHaveLength(1);
  });

  it("aba criada por outro acesso (ex.: o Preview) depois da lista lida: lê o que já tem nela", async () => {
    const g = googleFalso({ Outra: [["id", "nome"]] });
    const p = criar(g);
    await p.listar(aba("Outra")); // lista de abas fica na memória, sem "Medicação"
    g.abas.set("Medicação", { id: 99, linhas: [["id", "nome"], ["m1", "Remédio"]] });
    expect((await p.listar(aba("Medicação"))).map((r) => r.nome)).toEqual(["Remédio"]);
    expect(await p.adicionar(aba("Medicação"), { nome: "Outro" })).toMatchObject({ nome: "Outro" });
  });
});

describe("Google: gastar pouco da cota de leituras", () => {
  it("várias abas pedidas juntas viram uma leitura só (batchGet)", async () => {
    const g = googleFalso({ A: [["id", "nome"], ["1", "Ana"]], B: [["id", "nome"]], C: [["id", "nome"], ["2", "Bia"]] });
    const p = criar(g);
    const [a, , c] = await Promise.all([p.listar(aba("A")), p.listar(aba("B")), p.listar(aba("C"))]);
    expect(a.map((r) => r.nome)).toEqual(["Ana"]);
    expect(c.map((r) => r.nome)).toEqual(["Bia"]);
    expect(g.chamadas).toEqual(["GET ", "GET /values:batchGet"]); // 1 da lista de abas + 1 dos valores
  });

  it("a mesma aba lida de novo em seguida não chama o Google outra vez", async () => {
    const g = googleFalso({ A: [["id", "nome"], ["1", "Ana"]] });
    const p = criar(g);
    await p.listar(aba("A"));
    await p.listar(aba("A"));
    await Promise.all([p.listar(aba("A")), p.listar(aba("A"))]);
    expect(g.chamadas.filter((c) => c.startsWith("GET /values"))).toHaveLength(1);
  });

  it("depois de gravar, a próxima leitura busca de novo (não mostra dado velho)", async () => {
    const g = googleFalso({ A: [["id", "nome"]] });
    const p = criar(g);
    await p.listar(aba("A"));
    await p.adicionar(aba("A"), { nome: "Ana" });
    expect((await p.listar(aba("A"))).map((r) => r.nome)).toEqual(["Ana"]);
  });

  it("para atualizar ou excluir, sempre relê a aba (a linha pode ter mudado de lugar)", async () => {
    const g = googleFalso({ A: [["id", "nome"], ["a1", "Ana"], ["b2", "Bia"]] });
    const p = criar(g);
    await p.listar(aba("A")); // fica na memória
    g.abas.get("A")!.linhas.splice(1, 1); // alguém apagou a Ana direto na planilha
    await p.atualizar(aba("A"), "b2", { nome: "Bia Maria" });
    expect(g.abas.get("A")!.linhas).toEqual([["id", "nome"], ["b2", "Bia Maria"]]);
  });

  it("memória dura pouco: passado o tempo, lê de novo", async () => {
    const g = googleFalso({ A: [["id", "nome"]] });
    const p = criar(g, { memoriaMs: 0 });
    await p.listar(aba("A"));
    await new Promise((r) => setTimeout(r, 2));
    await p.listar(aba("A"));
    expect(g.chamadas.filter((c) => c.startsWith("GET /values"))).toHaveLength(2);
  });

  it("aba que não existe não faz recarregar a lista de abas toda hora", async () => {
    const g = googleFalso({ A: [["id"]] });
    const p = criar(g);
    expect(await p.lerAbaBruta("Nao existe")).toBeNull();
    expect(await p.lerAbaBruta("Nao existe")).toBeNull();
    expect(g.chamadas.filter((c) => c === "GET ")).toHaveLength(1);
  });

  it("limite excedido (429): espera e tenta de novo, sem mostrar erro", async () => {
    const g = googleFalso({ A: [["id", "nome"], ["1", "Ana"]] });
    const esperas: number[] = [];
    const p = criar(g, { dormir: async (ms: number) => void esperas.push(ms), esperasLimite: [10, 20, 40] });
    g.limitarProximas(2);
    expect((await p.listar(aba("A"))).map((r) => r.nome)).toEqual(["Ana"]);
    expect(esperas).toEqual([10, 20]);
  });

  it("se o limite continuar depois de todas as tentativas, o erro aparece", async () => {
    const g = googleFalso({ A: [["id", "nome"]] });
    const p = criar(g, { esperasLimite: [1] });
    g.limitarProximas(5);
    await expect(p.listar(aba("A"))).rejects.toThrow("Quota exceeded");
  });
});
