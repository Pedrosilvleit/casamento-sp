import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import {
  ABA_CONVIDADOS,
  adicionarConvidado,
  agruparPorFamilia,
  alternarPresenca,
  calcularTotais,
  editarConvidado,
  ehReservado,
  excluirConvidado,
  filtrarConvidados,
  limiteMaximo,
  listarConvidados,
  PrecisaConfirmarExtra,
  verificarVaga,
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
const crianca = (nome: string): DadosConvidado => ({
  ...adulto(nome),
  tipo: "crianca",
  ate10Anos: true,
});

describe("cadastro de convidados", () => {
  it("adiciona como pendente, sem data de resposta, e grava na aba Convidados", async () => {
    const planilha = new PlanilhaEmMemoria();
    const c = await adicionarConvidado(planilha, adulto("  Marcelo   Medeiros "));

    expect(c).toMatchObject({ nome: "Marcelo Medeiros", presenca: "pendente", dataResposta: "" });
    const bruto = (await planilha.lerAbaBruta("Convidados"))!;
    expect(bruto[0]).toEqual([...ABA_CONVIDADOS.colunas]);
    expect(bruto[1]).toEqual([c.id, "Marcelo Medeiros", "adulto", "nao", "", "pendente", "", "", "nao"]);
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

  it("criança é sempre até 10 anos e grava ate_10_anos = sim", async () => {
    const planilha = new PlanilhaEmMemoria();
    const c = await adicionarConvidado(planilha, { ...crianca("Noah"), ate10Anos: false });
    expect(c).toMatchObject({ tipo: "crianca", ate10Anos: true });
    expect((await planilha.lerAbaBruta("Convidados"))![1].slice(2, 4)).toEqual(["crianca", "sim"]);
  });

  it("linha antiga de criança que paga (ate_10_anos = nao) passa a contar como adulto", async () => {
    const planilha = new PlanilhaEmMemoria();
    await planilha.adicionar(ABA_CONVIDADOS, { nome: "Bia", tipo: "crianca", ate_10_anos: "nao", presenca: "pendente" });
    const [bia] = await listarConvidados(planilha);
    expect(bia).toMatchObject({ tipo: "adulto", ate10Anos: false });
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
    await adicionarConvidado(planilha, adulto("Lia, 12 anos"));
    await alternarPresenca(planilha, confirmado.id, "2026-11-05");
    await alternarPresenca(planilha, naoVai.id, "2026-11-05");
    await alternarPresenca(planilha, naoVai.id, "2026-11-05");

    expect(calcularTotais(await listarConvidados(planilha))).toEqual({
      total: 5,
      adultos: 4,
      criancas: 1,
      pagantes: 4,
      naoPagantes: 1,
      confirmados: 1,
      pendentes: 3,
      naoVao: 1,
      pagantesOcupandoVaga: 3,
      pagantesConfirmados: 1,
      pagantesPendentes: 2,
      reservados: 0,
      fornecedores: 0,
      vagasRestantes: 197,
      capacidadeExcedida: false,
      limiteMaximo: 230,
      extrasPermitidos: 30,
      extrasUsados: 0,
      extrasDisponiveis: 30,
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

describe("busca pelo nome da família", () => {
  it("com os nomes das famílias, a busca traz todos os membros da família", () => {
    const lista: Convidado[] = [
      { id: "1", nome: "Patrícia", tipo: "adulto", ate10Anos: false, familiaId: "f1", presenca: "pendente", dataResposta: "", observacao: "" },
      { id: "2", nome: "Noah", tipo: "crianca", ate10Anos: true, familiaId: "f1", presenca: "pendente", dataResposta: "", observacao: "" },
      { id: "3", nome: "André Medeiros", tipo: "adulto", ate10Anos: false, familiaId: "", presenca: "pendente", dataResposta: "", observacao: "" },
    ];
    const achados = filtrarConvidados(lista, { busca: "medeiros" }, { f1: "Família Medeiros" });
    expect(achados.map((c) => c.id)).toEqual(["3", "2", "1"]);
    expect(filtrarConvidados(lista, { busca: "medeiros" }).map((c) => c.id)).toEqual(["3"]);
  });
});

describe("lista agrupada por família", () => {
  const pessoa = (id: string, nome: string, familiaId = ""): Convidado => ({
    id, nome, tipo: "adulto", ate10Anos: false, familiaId, presenca: "pendente", dataResposta: "", observacao: "",
  });
  const familias = [
    { id: "f1", nome: "Medeiros" },
    { id: "f2", nome: "Albuquerque" },
    { id: "f3", nome: "Vazia" },
  ];

  it("junta os membros na família, em ordem de nome, e deixa o resto sem família", () => {
    const lista = [
      pessoa("1", "Patrícia", "f1"),
      pessoa("2", "Ana", "f1"),
      pessoa("3", "Zeca"),
      pessoa("4", "Bruno", "f2"),
      pessoa("5", "Caio"),
      pessoa("6", "Órfão", "f-apagada"),
    ];
    const { familias: grupos, semFamilia } = agruparPorFamilia(lista, familias);

    expect(grupos.map((g) => [g.nome, g.membros.map((m) => m.nome)])).toEqual([
      ["Albuquerque", ["Bruno"]],
      ["Medeiros", ["Ana", "Patrícia"]],
    ]);
    expect(semFamilia.map((c) => c.nome)).toEqual(["Caio", "Órfão", "Zeca"]);
  });

  it("não mostra família sem nenhum convidado", () => {
    expect(agruparPorFamilia([], familias)).toEqual({ familias: [], semFamilia: [] });
  });
});

describe("margem extra de 10% a 15% além dos 200", () => {
  const gente = (n: number, extra: Partial<Convidado> = {}): Convidado[] =>
    Array.from({ length: n }, (_, i) => ({
      id: String(i), nome: `P${i}`, tipo: "adulto", ate10Anos: false, familiaId: "", presenca: "pendente", dataResposta: "", observacao: "", ...extra,
    }));
  const naPlanilha = async (n: number) => {
    const planilha = new PlanilhaEmMemoria();
    await planilha.adicionarVarios(
      ABA_CONVIDADOS,
      gente(n).map((c) => ({ nome: c.nome, tipo: "adulto", ate_10_anos: "nao", presenca: "pendente" })),
    );
    return planilha;
  };

  it("o limite máximo é a capacidade + 15%, arredondado para cima", () => {
    expect(limiteMaximo(200)).toBe(230);
    expect(limiteMaximo(201)).toBe(232); // 231,15 → 232
    expect(limiteMaximo(10)).toBe(12); // 11,5 → 12
  });

  it("até 200 cabe; do 201º ao 230º precisa confirmar; depois de 230 não cabe", () => {
    expect(verificarVaga(gente(199), { tipo: "adulto" })).toEqual({ tipo: "livre" });
    expect(verificarVaga(gente(200), { tipo: "adulto" })).toMatchObject({ tipo: "extra", ocupadas: 200, limite: 230 });
    expect(verificarVaga(gente(229), { tipo: "adulto" })).toMatchObject({ tipo: "extra" });
    expect(verificarVaga(gente(230), { tipo: "adulto" })).toEqual({ tipo: "lotado", limite: 230 });
  });

  it("criança e quem não vai não ocupam vaga", () => {
    expect(verificarVaga(gente(230), { tipo: "crianca" })).toEqual({ tipo: "livre" });
    const comNaoVai = [...gente(200), ...gente(50, { presenca: "nao_vai" })];
    expect(verificarVaga(comNaoVai, { tipo: "adulto" })).toMatchObject({ tipo: "extra", ocupadas: 200 });
  });

  it("editar quem já ocupava vaga não pede confirmação; criança virando adulto pede", () => {
    const lista = [...gente(200), { ...gente(1)[0], id: "c", tipo: "crianca" as const, ate10Anos: true }];
    expect(verificarVaga(lista, { tipo: "adulto" }, "0")).toEqual({ tipo: "livre" });
    expect(verificarVaga(lista, { tipo: "adulto" }, "c")).toMatchObject({ tipo: "extra" });
  });

  it("totais mostram os extras usados e os que sobram", () => {
    expect(calcularTotais(gente(212))).toMatchObject({
      extrasPermitidos: 30, extrasUsados: 12, extrasDisponiveis: 18, vagasRestantes: -12,
    });
  });

  it("adicionar além de 200 pede confirmação e não grava; com o sim, grava", async () => {
    const planilha = await naPlanilha(200);
    await expect(adicionarConvidado(planilha, adulto("Extra"))).rejects.toBeInstanceOf(PrecisaConfirmarExtra);
    expect(await listarConvidados(planilha)).toHaveLength(200);

    await adicionarConvidado(planilha, adulto("Extra"), { confirmarExtra: true });
    expect(await listarConvidados(planilha)).toHaveLength(201);
  });

  it("no limite de 230 recusa mesmo com confirmação", async () => {
    const planilha = await naPlanilha(230);
    await expect(adicionarConvidado(planilha, adulto("Mais um"), { confirmarExtra: true })).rejects.toThrow(
      "limite de 230",
    );
  });
});

describe("vagas RESERVADO (pessoa ainda não definida, esperando o ok dos pais)", () => {
  it("marcada como reservada, entra com o nome RESERVADO, ignorando o nome digitado", async () => {
    const planilha = new PlanilhaEmMemoria();
    const vaga = await adicionarConvidado(planilha, { ...adulto("Fulano"), reservado: true });
    expect(vaga.nome).toBe("RESERVADO");
    expect(ehReservado(vaga)).toBe(true);
  });

  it("aceita nome vazio quando é reservada e conta como pagante", async () => {
    const planilha = new PlanilhaEmMemoria();
    await adicionarConvidado(planilha, { ...adulto(""), reservado: true });
    await adicionarConvidado(planilha, { ...adulto(""), reservado: true });
    expect(calcularTotais(await listarConvidados(planilha))).toMatchObject({ reservados: 2, pagantesOcupandoVaga: 2 });
  });

  it("não deixa cadastrar alguém chamado RESERVADO sem marcar a opção", async () => {
    await expect(adicionarConvidado(new PlanilhaEmMemoria(), adulto(" reservado "))).rejects.toThrow("Vaga reservada");
  });

  it("convidado já cadastrado não pode virar reservado nem ser renomeado para RESERVADO", async () => {
    const planilha = new PlanilhaEmMemoria();
    const ana = await adicionarConvidado(planilha, adulto("Ana"));
    await expect(editarConvidado(planilha, ana.id, { ...adulto("Ana"), reservado: true })).rejects.toThrow("Exclua");
    await expect(editarConvidado(planilha, ana.id, adulto("RESERVADO"))).rejects.toThrow("Vaga reservada");
    expect((await listarConvidados(planilha))[0].nome).toBe("Ana");
  });

  it("na vaga reservada só a observação muda", async () => {
    const planilha = new PlanilhaEmMemoria();
    const vaga = await adicionarConvidado(planilha, { ...adulto(""), reservado: true });
    const editada = await editarConvidado(planilha, vaga.id, {
      ...crianca("Beltrano"), familiaId: "f1", observacao: "  amiga da mãe da Sophia ",
    });
    expect(editada).toMatchObject({ nome: "RESERVADO", tipo: "adulto", familiaId: "", observacao: "amiga da mãe da Sophia" });
  });

  it("as linhas RESERVADO que vieram da migração já são vagas reservadas", async () => {
    const planilha = new PlanilhaEmMemoria();
    await planilha.adicionar(ABA_CONVIDADOS, { nome: "RESERVADO", tipo: "adulto", ate_10_anos: "nao", presenca: "pendente" });
    const [vaga] = await listarConvidados(planilha);
    expect(ehReservado(vaga)).toBe(true);
  });
});

describe("vagas de fornecedores", () => {
  it("marca e desmarca fornecedor em qualquer convidado, e ele conta como convidado normal", async () => {
    const planilha = new PlanilhaEmMemoria();
    const foto = await adicionarConvidado(planilha, { ...adulto("Lucas Fotógrafo"), fornecedor: true });
    expect(foto.fornecedor).toBe(true);
    expect(calcularTotais(await listarConvidados(planilha))).toMatchObject({ fornecedores: 1, pagantesOcupandoVaga: 1 });

    const ana = await adicionarConvidado(planilha, adulto("Ana"));
    await editarConvidado(planilha, ana.id, { ...adulto("Ana"), fornecedor: true });
    await editarConvidado(planilha, foto.id, { ...adulto("Lucas Fotógrafo"), fornecedor: false });
    const lista = await listarConvidados(planilha);
    expect(lista.map((c) => [c.nome, c.fornecedor])).toEqual([["Lucas Fotógrafo", false], ["Ana", true]]);
  });

  it("aba Convidados antiga, sem a coluna fornecedor, ganha a coluna sozinha", async () => {
    const antigas = ["id", "nome", "tipo", "ate_10_anos", "familia_id", "presenca", "data_resposta", "observacao"];
    const planilha = new PlanilhaEmMemoria({
      Convidados: [antigas, ["a1", "Ana", "adulto", "nao", "", "pendente", "", ""]],
    });
    const [ana] = await listarConvidados(planilha);
    expect(ana.fornecedor).toBe(false);
    await editarConvidado(planilha, "a1", { ...adulto("Ana"), fornecedor: true });
    const bruto = (await planilha.lerAbaBruta("Convidados"))!;
    expect(bruto[0].at(-1)).toBe("fornecedor");
    expect(bruto[1].at(-1)).toBe("sim");
  });
});
