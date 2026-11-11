import { describe, expect, it } from "vitest";
import { PlanilhaEmMemoria } from "@/lib/planilha/memoria";
import {
  listarAtividades,
  listarInscricoes,
  montarNotificacao,
  nomeDaPessoa,
  notificarOutros,
  notificarProprios,
  registrarAtividade,
  removerInscricao,
  salvarInscricao,
  type Enviador,
  type Inscricao,
} from "./atividades";

const PEDRO = "pedrosilv.leit@gmail.com";
const SOPHIA = "somedeiros14@gmail.com";
const aparelho = (n: number) => ({
  endpoint: `https://push.exemplo.com/${n}`,
  keys: { p256dh: `chave${n}`, auth: `auth${n}` },
});

describe("histórico de atividades", () => {
  it("guarda quem fez o quê e lista do mais recente para o mais antigo", async () => {
    const planilha = new PlanilhaEmMemoria();
    await registrarAtividade(planilha, { quando: "2026-11-11T20:00:00.000Z", autor: PEDRO, mensagem: "adicionou o convidado Ana", link: "/convidados?busca=Ana" });
    await registrarAtividade(planilha, { quando: "2026-11-11T21:00:00.000Z", autor: "SOMEDEIROS14@gmail.com ", mensagem: "registrou um pagamento", link: "https://fora.com" });

    const lista = await listarAtividades(planilha);
    expect(lista.map((a) => [a.autor, a.mensagem, a.link])).toEqual([
      [SOPHIA, "registrou um pagamento", "/"], // link de fora do app vira o início
      [PEDRO, "adicionou o convidado Ana", "/convidados?busca=Ana"],
    ]);
  });

  it("mostra o nome de cada um", () => {
    expect(nomeDaPessoa(PEDRO)).toBe("Pedro");
    expect(nomeDaPessoa(" SomeDeiros14@gmail.com")).toBe("Sophia");
    expect(nomeDaPessoa("joana@x.com")).toBe("Joana");
  });

  it("a notificação tem o nome do app, quem fez e o que fez", () => {
    const n = montarNotificacao({ id: "a1", quando: "", autor: PEDRO, mensagem: "adicionou o convidado Ana", link: "/convidados" });
    expect(n).toEqual({
      titulo: "Casamento S&P",
      texto: "Pedro adicionou o convidado Ana. Toque para ver.",
      link: "/convidados",
      etiqueta: "/convidados", // mudanças seguidas na mesma tela se substituem no celular
    });
  });
});

describe("notificações entre o Pedro e a Sophia", () => {
  it("o mesmo aparelho não é guardado duas vezes", async () => {
    const planilha = new PlanilhaEmMemoria();
    await salvarInscricao(planilha, PEDRO, aparelho(1), "2026-11-11T20:00:00Z");
    await salvarInscricao(planilha, PEDRO, aparelho(1), "2026-11-12T20:00:00Z");
    await salvarInscricao(planilha, SOPHIA, aparelho(2), "2026-11-11T20:00:00Z");
    expect(await listarInscricoes(planilha)).toHaveLength(2);

    await removerInscricao(planilha, aparelho(1).endpoint);
    expect((await listarInscricoes(planilha)).map((i) => i.email)).toEqual([SOPHIA]);
  });

  it("recusa inscrição sem endereço https ou sem chaves", async () => {
    await expect(
      salvarInscricao(new PlanilhaEmMemoria(), PEDRO, { endpoint: "http://x", keys: { p256dh: "a", auth: "b" } }, ""),
    ).rejects.toThrow("inválida");
  });

  it("avisa só a outra pessoa (todos os aparelhos dela), nunca quem fez", async () => {
    const planilha = new PlanilhaEmMemoria();
    await salvarInscricao(planilha, PEDRO, aparelho(1), "");
    await salvarInscricao(planilha, SOPHIA, aparelho(2), "");
    await salvarInscricao(planilha, SOPHIA, aparelho(3), "");
    const atividade = await registrarAtividade(planilha, { quando: "2026-11-11T20:00:00Z", autor: PEDRO, mensagem: "adicionou o convidado Ana", link: "/convidados" });

    const enviados: [string, string][] = [];
    const enviar: Enviador = async (i: Inscricao, c) => {
      enviados.push([i.endpoint, c.texto]);
      return { expirada: false };
    };
    expect(await notificarOutros(planilha, atividade, enviar)).toEqual({ enviadas: 2, falhas: 0, removidas: 0 });
    expect(enviados).toEqual([
      ["https://push.exemplo.com/2", "Pedro adicionou o convidado Ana. Toque para ver."],
      ["https://push.exemplo.com/3", "Pedro adicionou o convidado Ana. Toque para ver."],
    ]);
  });

  it("apaga aparelho expirado e segue para os outros mesmo se um falhar", async () => {
    const planilha = new PlanilhaEmMemoria();
    await salvarInscricao(planilha, SOPHIA, aparelho(1), "");
    await salvarInscricao(planilha, SOPHIA, aparelho(2), "");
    await salvarInscricao(planilha, SOPHIA, aparelho(3), "");
    const atividade = await registrarAtividade(planilha, { quando: "2026-11-11T20:00:00Z", autor: PEDRO, mensagem: "x", link: "/" });

    const enviar: Enviador = async (i) => {
      if (i.endpoint.endsWith("/1")) return { expirada: true };
      if (i.endpoint.endsWith("/2")) throw new Error("rede caiu");
      return { expirada: false };
    };
    expect(await notificarOutros(planilha, atividade, enviar)).toEqual({ enviadas: 1, falhas: 1, removidas: 1 });
    expect((await listarInscricoes(planilha)).map((i) => i.endpoint)).toEqual([
      "https://push.exemplo.com/2",
      "https://push.exemplo.com/3",
    ]);
  });

  it("o teste vai só para os aparelhos da própria pessoa", async () => {
    const planilha = new PlanilhaEmMemoria();
    await salvarInscricao(planilha, PEDRO, aparelho(1), "");
    await salvarInscricao(planilha, SOPHIA, aparelho(2), "");
    const recebeu: string[] = [];
    await notificarProprios(planilha, PEDRO, { titulo: "t", texto: "x", link: "/", etiqueta: "teste" }, async (i) => {
      recebeu.push(i.email);
      return { expirada: false };
    });
    expect(recebeu).toEqual([PEDRO]);
  });
});
