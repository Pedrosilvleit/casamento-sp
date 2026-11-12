/**
 * Teste de integração contra o Google Agenda de verdade (GOOGLE_AGENDA_ID do .env.local).
 * Não roda no `npm test`. Rodar com: npm run test:google
 * Cria um evento "Teste do app (pode ignorar)" daqui a 300 dias, altera e apaga em seguida.
 */
import { loadEnvConfig } from "@next/env";
import { afterAll, describe, expect, it } from "vitest";
import { somarDias } from "@/modulos/casal-calculo";
import { AgendaGoogle } from "./google";

(process.env as Record<string, string>).NODE_ENV = "development";
loadEnvConfig(process.cwd(), true, { info() {}, error: console.error });

const agenda = new AgendaGoogle(process.env.GOOGLE_AGENDA_ID!, {
  email: process.env.GOOGLE_CONTA_SERVICO_EMAIL!,
  chavePrivada: process.env.GOOGLE_CONTA_SERVICO_CHAVE!.replace(/\\n/g, "\n"),
});
const dia = somarDias(new Date().toISOString().slice(0, 10), 300);
const criados: string[] = [];

afterAll(async () => {
  for (const id of criados) await agenda.excluir(id);
});

describe("Google Agenda (integração)", () => {
  it("cria, lê, altera e apaga um evento", async () => {
    const novo = {
      titulo: "Teste do app (pode ignorar)",
      data: dia,
      inicio: "20:00",
      fim: "21:30",
      autor: "pedrosilv.leit@gmail.com",
      avisos: [1440, 60],
    };
    const criado = await agenda.criar(novo);
    criados.push(criado.id);
    expect(criado).toMatchObject({ data: dia, inicio: "20:00", fim: "21:30", autor: "pedrosilv.leit@gmail.com", avisos: [1440, 60] });

    const lidos = await agenda.listar(dia, dia);
    expect(lidos.find((e) => e.id === criado.id)?.titulo).toBe("Teste do app (pode ignorar)");

    // vira dia inteiro de dois dias
    const alterado = await agenda.atualizar(criado.id, { ...novo, inicio: "", fim: "", dataFim: somarDias(dia, 1), avisos: [] });
    expect(alterado).toMatchObject({ data: dia, dataFim: somarDias(dia, 1), inicio: "", avisos: [] });

    await agenda.excluir(criado.id);
    criados.pop();
    expect((await agenda.listar(dia, dia)).some((e) => e.id === criado.id)).toBe(false);
  }, 30_000);

  it("grava a cor do marcador e tira ao editar sem marcador", async () => {
    const novo = { titulo: "Teste cor (pode ignorar)", data: dia, inicio: "10:00", autor: "x@y.com", avisos: [], marcador: "m1", corGoogle: "3" };
    const criado = await agenda.criar(novo);
    criados.push(criado.id);
    expect(criado.marcador).toBe("m1");
    const alterado = await agenda.atualizar(criado.id, { ...novo, marcador: "", corGoogle: "" });
    expect(alterado.marcador).toBe("");
  }, 30_000);

  it("evento que se repete (medicação) abre as ocorrências", async () => {
    const criado = await agenda.criar({ titulo: "Teste repetição (pode ignorar)", data: dia, inicio: "09:00", autor: "x@y.com", avisos: [], tipo: "medicacao", repetirACadaDias: 14 });
    criados.push(criado.idBase);
    const lidos = (await agenda.listar(dia, somarDias(dia, 30))).filter((e) => e.idBase === criado.idBase);
    expect(lidos.map((e) => e.data)).toEqual([dia, somarDias(dia, 14), somarDias(dia, 28)]);
    expect(lidos[0]).toMatchObject({ tipo: "medicacao", repete: true });
  }, 30_000);
});
