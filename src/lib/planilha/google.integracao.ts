/**
 * Teste de integração contra o Google Planilhas de verdade (cópia TESTE do .env.local).
 * Não roda no `npm test`. Rodar com: npm run test:google
 * Usa uma aba temporária "_teste_<hora>" e a apaga no final.
 */
import { loadEnvConfig } from "@next/env";
import { afterAll, describe, expect, it } from "vitest";
import { PlanilhaGoogle } from "./google";
import type { DefinicaoAba } from "./tipos";

// O Next não carrega o .env.local quando NODE_ENV=test; aqui queremos as credenciais reais.
(process.env as Record<string, string>).NODE_ENV = "development";
loadEnvConfig(process.cwd(), true, { info() {}, error: console.error });

const planilha = new PlanilhaGoogle(process.env.PLANILHA_ID!, {
  email: process.env.GOOGLE_CONTA_SERVICO_EMAIL!,
  chavePrivada: process.env.GOOGLE_CONTA_SERVICO_CHAVE!.replace(/\\n/g, "\n"),
});
const aba: DefinicaoAba = { nome: `_teste_${Date.now()}`, colunas: ["id", "nome", "valor"] };

afterAll(async () => {
  await planilha.excluirAba(aba.nome);
});

describe("Google Planilhas (integração)", () => {
  it("cria a aba, grava, atualiza em lote, exclui e lê de volta", async () => {
    expect(await planilha.listar(aba)).toEqual([]);

    const [a, b, c] = await planilha.adicionarVarios(aba, [
      { nome: "Ana", valor: "10.00" },
      { nome: "Bia", valor: "20.50" },
      { nome: "Cris", valor: "30.00" },
    ]);
    const d = await planilha.adicionar(aba, { nome: "Dani", valor: "1.00" });

    await planilha.atualizar(aba, b.id, { nome: "Bia Maria" });
    await planilha.atualizarVarios(aba, [
      { id: c.id, dados: { valor: "31.00" } },
      { id: a.id, dados: { nome: "Ana Paula" } },
    ]);
    await planilha.excluir(aba, d.id);

    expect(await planilha.listar(aba)).toEqual([
      { id: a.id, nome: "Ana Paula", valor: "10.00" },
      { id: b.id, nome: "Bia Maria", valor: "20.50" },
      { id: c.id, nome: "Cris", valor: "31.00" },
    ]);
    const bruto = await planilha.lerAbaBruta(aba.nome);
    expect(bruto?.[0]).toEqual(["id", "nome", "valor"]);
    expect(await planilha.lerAbaBruta("aba que não existe")).toBeNull();

    // Leitura em lote (batchGet), inclusive com nome de aba com espaço e acento.
    const [lote, convidadosAntigos] = await Promise.all([
      planilha.listar(aba),
      planilha.lerAbaBruta("lista de convidados"),
    ]);
    expect(lote).toHaveLength(3);
    expect(convidadosAntigos?.length).toBeGreaterThan(1);

    // Versão nova do sistema com uma coluna a mais no fim: o cabeçalho é completado sozinho.
    const abaNova: DefinicaoAba = { ...aba, colunas: [...aba.colunas, "extra"] };
    expect((await planilha.listar(abaNova))[0]).toEqual({ id: a.id, nome: "Ana Paula", valor: "10.00", extra: "" });
    await planilha.atualizar(abaNova, a.id, { extra: "sim" });
    const depois = await planilha.lerAbaBruta(aba.nome);
    expect(depois?.[0]).toEqual(["id", "nome", "valor", "extra"]);
    expect(depois?.[1]).toEqual([a.id, "Ana Paula", "10.00", "sim"]);
  }, 60_000);
});
