import { describe, expect, it } from "vitest";
import {
  CabecalhoDivergente,
  RegistroNaoEncontrado,
  type AcessoPlanilha,
  type DefinicaoAba,
} from "./tipos";

/**
 * Comportamento que toda implementação do acesso à planilha deve ter.
 * Roda contra a planilha em memória nos testes automáticos; pode ser apontado
 * para uma cópia real da planilha numa verificação manual.
 */
export function contratoAcessoPlanilha(
  nome: string,
  criar: (abasIniciais?: Record<string, string[][]>) => AcessoPlanilha,
) {
  const pessoas: DefinicaoAba = { nome: "Pessoas", colunas: ["id", "nome", "cidade"] };

  describe(`acesso à planilha: ${nome}`, () => {
    it("cria a aba com o cabeçalho quando ela não existe e lista vazio", async () => {
      const planilha = criar();
      expect(await planilha.listar(pessoas)).toEqual([]);
      expect(await planilha.lerAbaBruta("Pessoas")).toEqual([["id", "nome", "cidade"]]);
    });

    it("adiciona registros com id único e os lista na ordem", async () => {
      const planilha = criar();
      const ana = await planilha.adicionar(pessoas, { nome: "Ana", cidade: "Recife" });
      const bia = await planilha.adicionar(pessoas, { nome: "Bia" });

      expect(ana.id).toMatch(/^[0-9a-f]{12}$/);
      expect(bia.id).not.toBe(ana.id);
      expect(await planilha.listar(pessoas)).toEqual([
        { id: ana.id, nome: "Ana", cidade: "Recife" },
        { id: bia.id, nome: "Bia", cidade: "" },
      ]);
    });

    it("ignora um id enviado ao adicionar e gera o próprio", async () => {
      const planilha = criar();
      const registro = await planilha.adicionar(pessoas, { id: "inventado", nome: "Ana" });
      expect(registro.id).not.toBe("inventado");
    });

    it("atualiza só os campos informados, pelo id", async () => {
      const planilha = criar();
      const ana = await planilha.adicionar(pessoas, { nome: "Ana", cidade: "Recife" });
      const bia = await planilha.adicionar(pessoas, { nome: "Bia", cidade: "Natal" });

      const atualizado = await planilha.atualizar(pessoas, bia.id, { cidade: "Olinda" });

      expect(atualizado).toEqual({ id: bia.id, nome: "Bia", cidade: "Olinda" });
      expect(await planilha.listar(pessoas)).toEqual([
        { id: ana.id, nome: "Ana", cidade: "Recife" },
        { id: bia.id, nome: "Bia", cidade: "Olinda" },
      ]);
    });

    it("não deixa mudar o id ao atualizar", async () => {
      const planilha = criar();
      const ana = await planilha.adicionar(pessoas, { nome: "Ana" });
      await planilha.atualizar(pessoas, ana.id, { id: "outro", nome: "Ana Maria" });
      expect(await planilha.listar(pessoas)).toEqual([{ id: ana.id, nome: "Ana Maria", cidade: "" }]);
    });

    it("exclui a linha do registro pelo id", async () => {
      const planilha = criar();
      const ana = await planilha.adicionar(pessoas, { nome: "Ana" });
      const bia = await planilha.adicionar(pessoas, { nome: "Bia" });

      await planilha.excluir(pessoas, ana.id);

      expect(await planilha.listar(pessoas)).toEqual([{ id: bia.id, nome: "Bia", cidade: "" }]);
    });

    it("avisa quando o id não existe", async () => {
      const planilha = criar();
      await expect(planilha.atualizar(pessoas, "nao-existe", { nome: "X" })).rejects.toBeInstanceOf(
        RegistroNaoEncontrado,
      );
      await expect(planilha.excluir(pessoas, "nao-existe")).rejects.toBeInstanceOf(
        RegistroNaoEncontrado,
      );
    });

    it("encontra o registro certo mesmo depois que as linhas mudam de lugar", async () => {
      const planilha = criar({
        Pessoas: [
          ["id", "nome", "cidade"],
          ["b2", "Bia", "Natal"],
          ["a1", "Ana", "Recife"],
        ],
      });
      await planilha.atualizar(pessoas, "a1", { cidade: "Olinda" });
      expect(await planilha.listar(pessoas)).toEqual([
        { id: "b2", nome: "Bia", cidade: "Natal" },
        { id: "a1", nome: "Ana", cidade: "Olinda" },
      ]);
    });

    it("ignora linhas totalmente em branco ao listar", async () => {
      const planilha = criar({
        Pessoas: [
          ["id", "nome", "cidade"],
          ["a1", "Ana", ""],
          ["", "", ""],
          ["b2", "Bia", ""],
        ],
      });
      expect((await planilha.listar(pessoas)).map((p) => p.id)).toEqual(["a1", "b2"]);
    });

    it("recusa trabalhar numa aba cujo cabeçalho foi alterado", async () => {
      const planilha = criar({ Pessoas: [["id", "Nome completo", "cidade"]] });
      await expect(planilha.listar(pessoas)).rejects.toBeInstanceOf(CabecalhoDivergente);
    });

    it("aceita colunas extras depois das esperadas", async () => {
      const planilha = criar({
        Pessoas: [
          ["id", "nome", "cidade", "anotação manual"],
          ["a1", "Ana", "Recife", "algo"],
        ],
      });
      expect(await planilha.listar(pessoas)).toEqual([{ id: "a1", nome: "Ana", cidade: "Recife" }]);
    });

    it("lê abas antigas em formato bruto e devolve null se a aba não existe", async () => {
      const planilha = criar({ "lista de convidados": [["Convidados"], ["Marcelo Medeiros"]] });
      expect(await planilha.lerAbaBruta("lista de convidados")).toEqual([
        ["Convidados"],
        ["Marcelo Medeiros"],
      ]);
      expect(await planilha.lerAbaBruta("não existe")).toBeNull();
    });
  });
}
