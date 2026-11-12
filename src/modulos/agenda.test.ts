import { describe, expect, it } from "vitest";
import { deGoogle, paraGoogle } from "@/lib/agenda/google";
import { AgendaEmMemoria } from "@/lib/agenda/memoria";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import { salvarInscricao, type ConteudoNotificacao, type Enviador, type Inscricao } from "./atividades";
import {
  CORES_MARCADOR,
  inicioDaSemana,
  conflitos,
  descreverAvisos,
  descreverQuando,
  estadoMedicacao,
  lerAvisos,
  marcarEventoComoAvisado,
  pessoaDoEmail,
  processarLembretes,
  proximaDose,
  registrarDose,
  salvarMedicacao,
  validarEvento,
  listarDoses,
  lerMedicacao,
  listarMarcadores,
  salvarMarcador,
} from "./agenda";

const PEDRO = "pedrosilv.leit@gmail.com";
const SOPHIA = "somedeiros14@gmail.com";
/** Horário de São Paulo → Date. */
const as = (dataHora: string) => new Date(`${dataHora}:00-03:00`);

async function cenario() {
  const planilha = new PlanilhaEmMemoria();
  const agenda = new AgendaEmMemoria();
  await salvarInscricao(planilha, PEDRO, { endpoint: "https://push/pedro", keys: { p256dh: "a", auth: "b" } }, "x");
  await salvarInscricao(planilha, SOPHIA, { endpoint: "https://push/sophia", keys: { p256dh: "a", auth: "b" } }, "x");
  const recebidas: { para: string; conteudo: ConteudoNotificacao }[] = [];
  const enviar: Enviador = async (i: Inscricao, conteudo) => {
    recebidas.push({ para: i.email, conteudo });
    return { expirada: false };
  };
  return { planilha, agenda, recebidas, enviar };
}

const evento = (titulo: string, data: string, inicio = "", avisos: number[] = [1440, 60]) =>
  validarEvento({ titulo, data, dataFim: "", diaInteiro: !inicio, inicio, fim: "", local: "", observacao: "", avisos }, PEDRO);

describe("avisos", () => {
  it("lê e descreve as escolhas", () => {
    expect(lerAvisos("60, 1440,60")).toEqual([1440, 60]);
    expect(lerAvisos("")).toEqual([]);
    expect(descreverAvisos([1440, 60])).toBe("1 dia e 1 hora antes");
    expect(descreverAvisos([10080, 2880, 30, 0])).toBe("1 semana, 2 dias e 30 minutos antes e na hora");
    expect(descreverAvisos([])).toBe("sem aviso");
    expect(descreverAvisos(null)).toBe("1 dia e 1 hora antes"); // padrão do evento marcado no celular
  });
});

describe("eventos", () => {
  it("valida o formulário", () => {
    expect(() => evento("", "2026-11-20")).toThrow("nome");
    expect(() => validarEvento({ titulo: "X", data: "2026-11-20", dataFim: "", diaInteiro: false, inicio: "", fim: "", local: "", observacao: "", avisos: [] }, PEDRO)).toThrow("horário");
    expect(() => validarEvento({ titulo: "X", data: "2026-11-20", dataFim: "", diaInteiro: false, inicio: "20:00", fim: "19:00", local: "", observacao: "", avisos: [] }, PEDRO)).toThrow("término");
    expect(evento("Jantar", "2026-11-20", "20:00")).toMatchObject({ titulo: "Jantar", inicio: "20:00", dataFim: "2026-11-20", autor: PEDRO });
  });

  it("acha os eventos que já ocupam a data", async () => {
    const agenda = new AgendaEmMemoria();
    await agenda.criar({ ...evento("Viagem", "2026-11-20"), dataFim: "2026-11-22" });
    await agenda.criar(evento("Dentista", "2026-11-25", "10:00"));
    const todos = await agenda.listar("2026-11-01", "2026-11-30");
    expect(conflitos(todos, "2026-11-21", "").map((e) => e.titulo)).toEqual(["Viagem"]);
    expect(conflitos(todos, "2026-11-23", "2026-11-25").map((e) => e.titulo)).toEqual(["Dentista"]);
    expect(conflitos(todos, "2026-11-24", "")).toEqual([]);
  });

  it("descreve quando é", () => {
    expect(descreverQuando({ data: "2026-11-20", dataFim: "2026-11-20", inicio: "20:00", fim: "22:00" })).toBe("sex., 20/11 às 20:00–22:00");
    expect(descreverQuando({ data: "2026-11-20", dataFim: "2026-11-20", inicio: "", fim: "" })).toBe("sex., 20/11 (dia inteiro)");
    expect(descreverQuando({ data: "2026-11-20", dataFim: "2026-11-22", inicio: "", fim: "" })).toBe("sex., 20/11 até dom., 22/11");
  });

  it("sabe quem marcou", () => {
    expect(pessoaDoEmail(PEDRO)).toBe("pedro");
    expect(pessoaDoEmail(SOPHIA.toUpperCase())).toBe("sophia");
    expect(pessoaDoEmail("")).toBe("outro");
  });
});

describe("Google Agenda", () => {
  it("converte o evento do app e volta igual", () => {
    const novo = { ...evento("Jantar", "2026-11-20", "20:00", [60]), local: "Casa da mãe" };
    const corpo = paraGoogle(novo) as Record<string, any>;
    expect(corpo.start).toMatchObject({ dateTime: "2026-11-20T20:00:00-03:00" });
    expect(corpo.end).toMatchObject({ dateTime: "2026-11-20T21:00:00-03:00" }); // sem término: 1 hora
    const volta = deGoogle({ id: "abc", ...corpo, start: { dateTime: "2026-11-20T23:00:00Z" }, end: { dateTime: "2026-11-21T00:00:00Z" } } as never);
    expect(volta).toMatchObject({ data: "2026-11-20", inicio: "20:00", fim: "21:00", autor: PEDRO, avisos: [60], local: "Casa da mãe" });
  });

  it("\"Sem aviso\" volta do Google como sem aviso (não \"na hora\")", () => {
    const corpo = paraGoogle(evento("Sem aviso", "2026-11-20", "20:00", [])) as Record<string, any>;
    expect(deGoogle({ id: "x", ...corpo, start: { dateTime: "2026-11-20T23:00:00Z" } } as never).avisos).toEqual([]);
  });

  it("dia inteiro: o fim do Google é o dia seguinte", () => {
    const corpo = paraGoogle({ ...evento("Viagem", "2026-11-20"), dataFim: "2026-11-22" }) as Record<string, any>;
    expect(corpo.start).toMatchObject({ date: "2026-11-20" });
    expect(corpo.end).toMatchObject({ date: "2026-11-23" });
    expect(deGoogle({ id: "x", start: { date: "2026-11-20" }, end: { date: "2026-11-23" } })).toMatchObject({ data: "2026-11-20", dataFim: "2026-11-22", inicio: "" });
  });

  it("evento marcado no celular: quem criou é o autor e o aviso é o padrão", () => {
    const e = deGoogle({ id: "x", recurringEventId: "base", start: { date: "2026-11-20" }, end: { date: "2026-11-21" }, creator: { email: "SomeDeiros14@gmail.com" } }, "app@conta.iam");
    expect(e).toMatchObject({ autor: SOPHIA, avisos: null, idBase: "base", repete: true, tipo: "evento" });
    // criado pela conta do app sem a marcação: autor desconhecido
    expect(deGoogle({ id: "y", start: { date: "2026-11-20" }, creator: { email: "app@conta.iam" } }, "app@conta.iam").autor).toBe("");
  });
});

describe("despertador", () => {
  it("na primeira vez não avisa dos eventos que já existiam", async () => {
    const { planilha, agenda, recebidas, enviar } = await cenario();
    agenda.marcarPeloCelular({ titulo: "Antigo", data: "2026-12-01", autor: SOPHIA });
    const r = await processarLembretes(planilha, agenda, as("2026-11-12T10:00"), enviar);
    expect(r.novos).toBe(0);
    expect(recebidas).toEqual([]);
  });

  it("evento marcado no celular avisa só a outra pessoa, uma vez", async () => {
    const { planilha, agenda, recebidas, enviar } = await cenario();
    await processarLembretes(planilha, agenda, as("2026-11-12T10:00"), enviar);
    agenda.marcarPeloCelular({ titulo: "Cabeleireiro", data: "2026-12-05", inicio: "15:00", autor: SOPHIA });
    await processarLembretes(planilha, agenda, as("2026-11-12T10:05"), enviar);
    await processarLembretes(planilha, agenda, as("2026-11-12T10:10"), enviar);
    expect(recebidas).toHaveLength(1);
    expect(recebidas[0].para).toBe(PEDRO);
    expect(recebidas[0].conteudo.texto).toBe("Sophia marcou um evento: Cabeleireiro, sáb., 05/12 às 15:00. Toque para ver.");
  });

  it("evento marcado pelo app não é avisado de novo pelo despertador", async () => {
    const { planilha, agenda, recebidas, enviar } = await cenario();
    await processarLembretes(planilha, agenda, as("2026-11-12T10:00"), enviar);
    const criado = await agenda.criar(evento("Jantar", "2026-12-20", "20:00"));
    await marcarEventoComoAvisado(planilha, criado.idBase, new Date());
    await processarLembretes(planilha, agenda, as("2026-11-12T10:05"), enviar);
    expect(recebidas).toEqual([]);
  });

  it("manda cada aviso uma vez, para os dois, na hora certa", async () => {
    const { planilha, agenda, recebidas, enviar } = await cenario();
    await agenda.criar(evento("Jantar", "2026-11-20", "20:00", [1440, 60]));
    await processarLembretes(planilha, agenda, as("2026-11-19T19:55"), enviar);
    expect(recebidas).toEqual([]);
    await processarLembretes(planilha, agenda, as("2026-11-19T20:00"), enviar);
    await processarLembretes(planilha, agenda, as("2026-11-19T20:05"), enviar);
    expect(recebidas.map((r) => r.para).sort()).toEqual([PEDRO, SOPHIA]);
    expect(recebidas[0].conteudo.texto).toBe("Jantar: amanhã às 20:00.");
    await processarLembretes(planilha, agenda, as("2026-11-20T19:02"), enviar);
    expect(recebidas).toHaveLength(4);
    expect(recebidas[3].conteudo.texto).toBe("Jantar: hoje às 20:00.");
  });

  it("dia inteiro avisa às 9h; aviso muito atrasado não é mandado", async () => {
    const { planilha, agenda, recebidas, enviar } = await cenario();
    await agenda.criar(evento("Prova do vestido", "2026-11-20", "", [1440]));
    await processarLembretes(planilha, agenda, as("2026-11-19T09:01"), enviar);
    expect(recebidas.map((r) => r.conteudo.texto)).toEqual(["Prova do vestido: amanhã.", "Prova do vestido: amanhã."]);

    const perdido = await agenda.criar(evento("Perdido", "2026-11-20", "", [1440]));
    await marcarEventoComoAvisado(planilha, perdido.idBase, new Date());
    await processarLembretes(planilha, agenda, as("2026-11-19T22:00"), enviar); // 13 h depois
    expect(recebidas).toHaveLength(2);
  });
});

describe("medicação", () => {
  it("próxima dose = última + intervalo; sem dose, a data de referência", () => {
    const m = { intervaloDias: 14, primeiraDose: "2026-11-10" };
    expect(proximaDose(m, [])).toBe("2026-11-10");
    expect(proximaDose(m, [{ data: "2026-11-01" }, { data: "2026-11-12" }])).toBe("2026-11-26");
  });

  it("registrar a dose move a próxima e o evento do celular", async () => {
    const { planilha, agenda } = await cenario();
    await salvarMedicacao(planilha, agenda, { nome: "Medicação da Sophia", intervaloDias: 14, horario: "09:00", primeiraDose: "2026-11-12" }, SOPHIA);
    let eventos = await agenda.listar("2026-11-01", "2026-12-31");
    expect(eventos.map((e) => [e.data, e.tipo])).toEqual([["2026-11-12", "medicacao"], ["2026-11-26", "medicacao"], ["2026-12-10", "medicacao"], ["2026-12-24", "medicacao"]]);

    const proxima = await registrarDose(planilha, agenda, "2026-11-13", SOPHIA, as("2026-11-13T10:00"));
    expect(proxima).toBe("2026-11-27");
    eventos = await agenda.listar("2026-11-01", "2026-12-31");
    expect(eventos[0].data).toBe("2026-11-27");
    expect(eventos).toHaveLength(3);

    const m = (await lerMedicacao(planilha))!;
    expect(estadoMedicacao(m, await listarDoses(planilha), "2026-11-29")).toMatchObject({ proxima: "2026-11-27", diasAte: -2 });
    await expect(registrarDose(planilha, agenda, "2026-12-01", SOPHIA, as("2026-11-13T10:00"))).rejects.toThrow("futuro");
  });

  it("lembra no dia e, sem registro, um aviso por dia de atraso", async () => {
    const { planilha, agenda, recebidas, enviar } = await cenario();
    await salvarMedicacao(planilha, agenda, { nome: "Medicação da Sophia", intervaloDias: 14, horario: "09:00", primeiraDose: "2026-11-20" }, SOPHIA);
    await processarLembretes(planilha, agenda, as("2026-11-20T08:55"), enviar);
    expect(recebidas).toEqual([]);
    await processarLembretes(planilha, agenda, as("2026-11-20T09:00"), enviar);
    await processarLembretes(planilha, agenda, as("2026-11-20T15:00"), enviar);
    expect(recebidas.map((r) => r.conteudo.titulo)).toEqual(["💊 Hoje é dia da Medicação da Sophia", "💊 Hoje é dia da Medicação da Sophia"]);

    await processarLembretes(planilha, agenda, as("2026-11-21T09:00"), enviar);
    expect(recebidas).toHaveLength(4);
    expect(recebidas[3].conteudo.texto).toContain("Atrasada 1 dia");

    await registrarDose(planilha, agenda, "2026-11-21", SOPHIA, as("2026-11-21T09:30"));
    await processarLembretes(planilha, agenda, as("2026-11-22T09:00"), enviar);
    expect(recebidas).toHaveLength(4);
  });
});

describe("marcadores de cor", () => {
  it("as cores de Pedro, Sophia e da medicação não podem ser escolhidas", async () => {
    const planilha = new PlanilhaEmMemoria();
    for (const cor of ["salvia", "rose", "dourado", "flamingo", "banana", ""]) {
      await expect(salvarMarcador(planilha, { nome: "X", cor })).rejects.toThrow("reservadas");
    }
    expect(CORES_MARCADOR.map((c) => c.google)).not.toContain("2"); // sálvia do Google
    expect(CORES_MARCADOR.map((c) => c.google)).not.toContain("4"); // flamingo (rosé)
    expect(CORES_MARCADOR.map((c) => c.google)).not.toContain("5"); // banana (dourado)
  });

  it("cria, não repete nome e lista em ordem", async () => {
    const planilha = new PlanilhaEmMemoria();
    await salvarMarcador(planilha, { nome: "Saúde", cor: "uva" });
    await salvarMarcador(planilha, { nome: "Casamento", cor: "pavao" });
    await expect(salvarMarcador(planilha, { nome: " saúde ", cor: "tomate" })).rejects.toThrow("Já existe");
    await expect(salvarMarcador(planilha, { nome: "  ", cor: "tomate" })).rejects.toThrow("nome");
    expect((await listarMarcadores(planilha)).map((m) => m.nome)).toEqual(["Casamento", "Saúde"]);
  });

  it("o evento leva o marcador e a cor do Google; marcador apagado = sem marcador", async () => {
    const planilha = new PlanilhaEmMemoria();
    const saude = await salvarMarcador(planilha, { nome: "Saúde", cor: "uva" });
    const base = { titulo: "Dentista", data: "2026-11-25", dataFim: "", diaInteiro: false, inicio: "10:00", fim: "", local: "", observacao: "", avisos: [] };
    expect(validarEvento({ ...base, marcador: saude.id }, PEDRO, [saude])).toMatchObject({ marcador: saude.id, corGoogle: "3" });
    expect(validarEvento({ ...base, marcador: "apagado" }, PEDRO, [saude])).toMatchObject({ marcador: "", corGoogle: "" });

    const corpo = paraGoogle(validarEvento({ ...base, marcador: saude.id }, PEDRO, [saude])) as Record<string, any>;
    expect(corpo.colorId).toBe("3");
    expect(deGoogle({ id: "x", ...corpo, start: { dateTime: "2026-11-25T13:00:00Z" } } as never).marcador).toBe(saude.id);
    expect((paraGoogle(validarEvento(base, PEDRO)) as Record<string, any>).colorId).toBeNull(); // tira a cor ao editar
  });
});

describe("semana", () => {
  it("começa no domingo, como o calendário", () => {
    expect(inicioDaSemana("2026-11-12")).toBe("2026-11-08"); // quinta → domingo
    expect(inicioDaSemana("2026-11-08")).toBe("2026-11-08");
    expect(inicioDaSemana("2027-01-02")).toBe("2026-12-27"); // virada de ano
  });
});
