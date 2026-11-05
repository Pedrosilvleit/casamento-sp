import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import {
  ABA_CONVIDADOS,
  adicionarConvidado,
  alternarPresenca,
  calcularTotais,
  editarConvidado,
  excluirConvidado,
  filtrarConvidados,
  listarConvidados,
  type Convidado,
  type DadosConvidado,
} from "./convidados";

const adulto = (nome: string, extra: Partial<DadosConvidado> = {}): DadosConvidado => ({
  nome,
  tipo: "adulto",
  ate10Anos: false,
  familiaId: "",
  observacao: "",
  ...extra,
});
const crianca = (nome: string, ate10Anos = true): DadosConvidado => ({
  ...adulto(nome),
  tipo: "crianca",
  ate10Anos,
});

describe("cadastro de convidados", () => {
  it("adiciona como pendente, sem data de resposta, e grava na aba Convidados", async () => {
    const planilha = new PlanilhaEmMemoria();
    const c = await adicionarConvidado(planilha, adulto("  Marcelo   Medeiros "));

    expect(c).toMatchObject({ nome: "Marcelo Medeiros", presenca: "pendente", dataResposta: "" });
    const bruto = (await planilha.lerAbaBruta("Convidados"))!;
    expect(bruto[0]).toEqual([...ABA_CONVIDADOS.colunas]);
    expect(bruto[1]).toEqual([c.id, "Marcelo Medeiros", "adulto", "nao", "", "pendente", "", ""]);
  });

  it("recusa nome vazio", async () => {
    await expect(adicionarConvidado(new PlanilhaEmMemoria(), adulto("   "))).rejects.toThrow(
      "Informe o nome",
    );
  });

  it("adulto nunca fica marcado como até 10 anos", async () => {
    const c = await adicionarConvidado(new PlanilhaEmMemoria(), adulto("Ana", { ate10Anos: true }));
    expect(c.ate10Anos).toBe(false);
  });

  it("edita todos os dados, inclusive o nome, sem mexer na presença", async () => {
    const planilha = new PlanilhaEmMemoria();
    const c = await adicionarConvidado(planilha, adulto("Julia"));
    await alternarPresenca(planilha, c.id, "2026-11-05");

    const editado = await editarConvidado(planilha, c.id, adulto("Julia Santinelli", { observacao: "vegetariana" }));

    expect(editado).toMatchObject({
      nome: "Julia Santinelli",
      observacao: "vegetariana",
      presenca: "confirmado",
      dataResposta: "2026-11-05",
    });
  });

  it("exclui o convidado da planilha", async () => {
    const planilha = new PlanilhaEmMemoria();
    const a = await adicionarConvidado(planilha, adulto("Ana"));
    const b = await adicionarConvidado(planilha, adulto("Bia"));
    await excluirConvidado(planilha, a.id);
    expect((await listarConvidados(planilha)).map((c) => c.id)).toEqual([b.id]);
  });
});

describe("presença com um toque", () => {
  it("segue o ciclo pendente → confirmado → não vai → pendente, com a data da resposta", async () => {
    const planilha = new PlanilhaEmMemoria();
    const { id } = await adicionarConvidado(planilha, adulto("Ana"));

    expect(await alternarPresenca(planilha, id, "2026-11-05")).toMatchObject({
      presenca: "confirmado",
      dataResposta: "2026-11-05",
    });
    expect(await alternarPresenca(planilha, id, "2026-11-07")).toMatchObject({
      presenca: "nao_vai",
      dataResposta: "2026-11-07",
    });
    expect(await alternarPresenca(planilha, id, "2026-11-08")).toMatchObject({
      presenca: "pendente",
      dataResposta: "",
    });
  });
});

describe("busca e filtros", () => {
  const lista: Convidado[] = [
    { id: "1", nome: "Patrícia Medeiros", tipo: "adulto", ate10Anos: false, familiaId: "f1", presenca: "confirmado", dataResposta: "2026-11-01", observacao: "" },
    { id: "2", nome: "Noah", tipo: "crianca", ate10Anos: true, familiaId: "f1", presenca: "pendente", dataResposta: "", observacao: "" },
    { id: "3", nome: "André Luiz Lopes", tipo: "adulto", ate10Anos: false, familiaId: "", presenca: "nao_vai", dataResposta: "2026-11-02", observacao: "" },
  ];

  it("busca sem diferenciar acentos nem maiúsculas e ordena por nome", () => {
    expect(filtrarConvidados(lista, { busca: "PATRICIA" }).map((c) => c.id)).toEqual(["1"]);
    expect(filtrarConvidados(lista, { busca: "andre" }).map((c) => c.id)).toEqual(["3"]);
    expect(filtrarConvidados(lista, {}).map((c) => c.nome)).toEqual([
      "André Luiz Lopes",
      "Noah",
      "Patrícia Medeiros",
    ]);
  });

  it("filtra por presença, tipo e família", () => {
    expect(filtrarConvidados(lista, { presenca: "pendente" }).map((c) => c.id)).toEqual(["2"]);
    expect(filtrarConvidados(lista, { tipo: "adulto" }).map((c) => c.id)).toEqual(["3", "1"]);
    expect(filtrarConvidados(lista, { familiaId: "f1" }).map((c) => c.id)).toEqual(["2", "1"]);
    expect(filtrarConvidados(lista, { familiaId: "sem" }).map((c) => c.id)).toEqual(["3"]);
  });
});

describe("totais e vagas dos 200 contratados", () => {
  it("pendente ocupa vaga, quem não vai libera, criança até 10 anos não conta", async () => {
    const planilha = new PlanilhaEmMemoria();
    await adicionarConvidado(planilha, adulto("Pendente"));
    const confirmado = await adicionarConvidado(planilha, adulto("Confirmado"));
    const naoVai = await adicionarConvidado(planilha, adulto("Não vai"));
    await adicionarConvidado(planilha, crianca("Noah"));
    await adicionarConvidado(planilha, crianca("Criança de 12", false));
    await alternarPresenca(planilha, confirmado.id, "2026-11-05");
    await alternarPresenca(planilha, naoVai.id, "2026-11-05");
    await alternarPresenca(planilha, naoVai.id, "2026-11-05");

    expect(calcularTotais(await listarConvidados(planilha))).toEqual({
      total: 5,
      adultos: 3,
      criancas: 2,
      pagantes: 4,
      naoPagantes: 1,
      confirmados: 1,
      pendentes: 3,
      naoVao: 1,
      pagantesOcupandoVaga: 3,
      vagasRestantes: 197,
      capacidadeExcedida: false,
    });
  });

  it("avisa quando os pagantes passam da capacidade", () => {
    const pagantes = Array.from({ length: 3 }, (_, i): Convidado => ({
      id: String(i), nome: `P${i}`, tipo: "adulto", ate10Anos: false, familiaId: "", presenca: "pendente", dataResposta: "", observacao: "",
    }));
    expect(calcularTotais(pagantes, 2)).toMatchObject({ vagasRestantes: -1, capacidadeExcedida: true });
    expect(calcularTotais(pagantes, 3)).toMatchObject({ vagasRestantes: 0, capacidadeExcedida: false });
  });
});
