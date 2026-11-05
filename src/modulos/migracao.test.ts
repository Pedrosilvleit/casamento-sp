import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import { CORTEJO, COPIA_DE_FINANCEIRO, LISTA_DE_CONVIDADOS } from "./__fixtures__/abas-antigas";
import { calcularTotais, listarConvidados } from "./convidados";
import { listarBlocos } from "./cortejo";
import { acharBuffet, resumirFinanceiro } from "./financeiro-casamento";
import { listarLancamentos } from "./financeiro-casados";
import { listarFamilias } from "./familias";
import { lerPagamentosBuffet, migrar, MigracaoJaFeita } from "./migracao";

const ABAS_ANTIGAS = {
  "lista de convidados": LISTA_DE_CONVIDADOS,
  FINANCEIRO: [["planilha antiga que não deve ser usada"]],
  "Cópia de FINANCEIRO": COPIA_DE_FINANCEIRO,
  cortejo: CORTEJO,
};

const planilhaAntiga = () => new PlanilhaEmMemoria(structuredClone(ABAS_ANTIGAS));

describe("migração das abas antigas", () => {
  it("migra convidados: coluna A adultos, E e F as 15 crianças até 10 anos, todos pendentes", async () => {
    const planilha = planilhaAntiga();
    const relatorio = await migrar(planilha);
    const convidados = await listarConvidados(planilha);

    expect(relatorio).toMatchObject({ adultos: 20, criancas: 15, reservados: 4 });
    expect(convidados).toHaveLength(35);
    expect(convidados.every((c) => c.presenca === "pendente" && !c.familiaId && !c.dataResposta)).toBe(true);
    const criancas = convidados.filter((c) => c.tipo === "crianca");
    expect(criancas).toHaveLength(15);
    expect(criancas.every((c) => c.ate10Anos)).toBe(true);
    expect(criancas.map((c) => c.nome)).toContain("Jotape"); // espaço sobrando removido
    expect(convidados.map((c) => c.nome)).not.toContain("Convidados");
    expect(convidados.map((c) => c.nome)).not.toContain("Total Casamento:");
    expect(calcularTotais(convidados)).toMatchObject({ pagantes: 20, naoPagantes: 15 });
  });

  it("migra os RESERVADO como convidados e avisa os nomes repetidos sem juntar", async () => {
    const planilha = planilhaAntiga();
    const relatorio = await migrar(planilha);
    const nomes = (await listarConvidados(planilha)).map((c) => c.nome);

    expect(nomes.filter((n) => n === "RESERVADO")).toHaveLength(4);
    expect(nomes.filter((n) => n === "Samuel")).toHaveLength(2);
    expect(relatorio.repetidos).toEqual([{ nome: "Samuel", vezes: 2 }]);
  });

  it("migra o buffet da Cópia de FINANCEIRO: pago R$24.891,44 e saldo R$27.108,56", async () => {
    const planilha = planilhaAntiga();
    const relatorio = await migrar(planilha);
    const { resumos } = await resumirFinanceiro(planilha, "2026-11-05");
    const buffet = acharBuffet(resumos)!;

    expect(relatorio.totalPagoBuffet).toBe(24891.44);
    expect(buffet.contrato).toMatchObject({ valorTotal: 52000, prazo: "2027-06-25", situacao: "em_aberto" });
    expect(buffet).toMatchObject({ pago: 24891.44, saldo: 27108.56, meses: 8, valorMensal: 3388.57 });
    expect(buffet.pagamentos.map((p) => [p.data, p.tipo, p.valor])).toEqual([
      ["2026-03-01", "entrada", 7800],
      ["2026-03-01", "parcela", 3093.31],
      ["2026-04-01", "parcela", 1600],
      ["2026-05-01", "parcela", 1748.13],
      ["2026-06-01", "parcela", 950],
      ["2026-07-01", "parcela", 3700],
      ["2026-08-01", "parcela", 1000],
      ["2026-09-01", "parcela", 3700],
      ["2026-10-01", "parcela", 1300],
    ]);
  });

  it("os meses do buffet que viram o ano caem em 2027", () => {
    const linhas = [["MÊS", "PAGAMENTO"], ["NOVEMBRO", "10"], ["DEZEMBRO", "20"], ["JANEIRO", "30"], ["", ""], ["Entrada:", "5"]];
    expect(lerPagamentosBuffet(linhas)).toEqual([
      { data: "2026-11-01", tipo: "entrada", valor: 5 },
      { data: "2026-11-01", tipo: "parcela", valor: 10 },
      { data: "2026-12-01", tipo: "parcela", valor: 20 },
      { data: "2027-01-01", tipo: "parcela", valor: 30 },
    ]);
  });

  it("migra o Storymaker quitado: maio R$60 + junho a novembro R$90", async () => {
    const planilha = planilhaAntiga();
    await migrar(planilha);
    const story = (await resumirFinanceiro(planilha, "2026-11-05")).resumos.find(
      (r) => r.contrato.nome === "Storymaker",
    )!;
    expect(story).toMatchObject({ pago: 600, saldo: 0, quitado: true });
    expect(story.pagamentos.map((p) => p.valor)).toEqual([60, 90, 90, 90, 90, 90, 90]);
  });

  it("migra o cortejo com os blocos, a ordem das linhas e as observações no par certo", async () => {
    const planilha = planilhaAntiga();
    const relatorio = await migrar(planilha);
    const blocos = await listarBlocos(planilha);
    const resumo = blocos.map((b) => [
      b.nome,
      b.pares.map((p) => [p.pessoa1, p.pessoa2, p.observacao].filter(Boolean).join(" + ")),
    ]);

    expect(relatorio.blocosCortejo).toEqual(["Pais", "Avós", "Padrinhos", "Demoiselle", "Daminha", "Noiva", "Pajens e daminhas"]);
    expect(resumo[0]).toEqual(["Pais", ["Eli + Noivo", "Junior + Ju"]]);
    expect(resumo[1]).toEqual(["Avós", ["Lamirte + João + (dourado)", "Lucia + Mario + João Pedro"]]);
    expect(resumo[2][1]).toHaveLength(14);
    expect(resumo.slice(3)).toEqual([
      ["Demoiselle", ["Aísha + Giulia + -> Rosa"]],
      ["Daminha", ["Gigi + pétalas"]],
      ["Noiva", ["Noiva + Marcelo"]],
      ["Pajens e daminhas", ["Bento + Maya + -> Bíblia", "Mel + gustavo + -> aliança"]],
    ]);
    expect(blocos.flatMap((b) => b.pares).map((p) => p.ordem)).toEqual(
      Array.from({ length: relatorio.paresCortejo }, (_, i) => i + 1),
    );
  });

  it("cria Famílias, Financeiro Casados e Preferências vazias e não mexe nas abas antigas", async () => {
    const planilha = planilhaAntiga();
    await migrar(planilha);
    expect(await listarFamilias(planilha)).toEqual([]);
    expect(await listarLancamentos(planilha)).toEqual([]);
    expect(await planilha.lerAbaBruta("Preferências")).toEqual([["id", "email", "bloco", "visivel"]]);

    const depois = planilha.instantaneo();
    for (const [nome, linhas] of Object.entries(ABAS_ANTIGAS)) expect(depois[nome]).toEqual(linhas);
  });

  it("recusa rodar uma segunda vez sem alterar nada", async () => {
    const planilha = planilhaAntiga();
    await migrar(planilha);
    const antes = planilha.instantaneo();

    await expect(migrar(planilha)).rejects.toBeInstanceOf(MigracaoJaFeita);
    expect(planilha.instantaneo()).toEqual(antes);
  });

  it("recusa rodar se alguém já cadastrou dados numa aba nova", async () => {
    const planilha = new PlanilhaEmMemoria({
      ...structuredClone(ABAS_ANTIGAS),
      Cortejo: [["id", "bloco", "ordem", "pessoa_1", "pessoa_2", "observacao"], ["x", "Pais", "1", "A", "B", ""]],
    });
    await expect(migrar(planilha)).rejects.toThrow("Cortejo");
  });

  it("avisa se uma aba antiga não existe, antes de gravar qualquer coisa", async () => {
    const planilha = new PlanilhaEmMemoria({ "lista de convidados": LISTA_DE_CONVIDADOS });
    await expect(migrar(planilha)).rejects.toThrow("Cópia de FINANCEIRO");
    expect(await planilha.lerAbaBruta("Convidados")).toBeNull();
  });
});
