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

    it("acrescenta no cabeçalho as colunas novas do fim, quando a aba é de uma versão antiga", async () => {
      const comTelefone: DefinicaoAba = { nome: "Pessoas", colunas: ["id", "nome", "cidade", "telefone"] };
      const planilha = criar({ Pessoas: [["id", "nome", "cidade"], ["a1", "Ana", "Recife"]] });

      expect(await planilha.listar(comTelefone)).toEqual([{ id: "a1", nome: "Ana", cidade: "Recife", telefone: "" }]);
      await planilha.atualizar(comTelefone, "a1", { telefone: "81 9999" });

      const bruto = await planilha.lerAbaBruta("Pessoas");
      expect(bruto?.[0]).toEqual(["id", "nome", "cidade", "telefone"]);
      expect(bruto?.[1]).toEqual(["a1", "Ana", "Recife", "81 9999"]);
    });

    it("não acrescenta coluna nova por cima de uma coluna manual que já está no lugar", async () => {
      const comTelefone: DefinicaoAba = { nome: "Pessoas", colunas: ["id", "nome", "cidade", "telefone"] };
      const planilha = criar({ Pessoas: [["id", "nome", "cidade", "anotação manual"]] });
      await expect(planilha.listar(comTelefone)).rejects.toBeInstanceOf(CabecalhoDivergente);
    });

    it("não cria aba com o nome de outra que só difere em maiúsculas (o Google não deixa)", async () => {
      const planilha = criar({ pessoas: [["Lista à mão"], ["Ana"]] });
      await expect(planilha.listar(pessoas)).rejects.toThrow("already exists");
      expect(await planilha.lerAbaBruta("pessoas")).toEqual([["Lista à mão"], ["Ana"]]);
    });

    it("adiciona vários registros de uma vez, cada um com id próprio", async () => {
      const planilha = criar();
      const novos = await planilha.adicionarVarios(pessoas, [{ nome: "Ana" }, { nome: "Bia" }]);
      expect(novos).toHaveLength(2);
      expect(novos[0].id).not.toBe(novos[1].id);
      expect((await planilha.listar(pessoas)).map((p) => p.nome)).toEqual(["Ana", "Bia"]);
      expect(await planilha.adicionarVarios(pessoas, [])).toEqual([]);
    });

    it("atualiza vários registros de uma vez", async () => {
      const planilha = criar({
        Pessoas: [
          ["id", "nome", "cidade"],
          ["a1", "Ana", "Recife"],
          ["b2", "Bia", "Natal"],
          ["c3", "Cris", "Olinda"],
        ],
      });
      await planilha.atualizarVarios(pessoas, [
        { id: "c3", dados: { cidade: "Recife" } },
        { id: "a1", dados: { nome: "Ana Maria" } },
      ]);
      expect(await planilha.listar(pessoas)).toEqual([
        { id: "a1", nome: "Ana Maria", cidade: "Recife" },
        { id: "b2", nome: "Bia", cidade: "Natal" },
        { id: "c3", nome: "Cris", cidade: "Recife" },
      ]);
    });

    it("não grava nada no lote se algum id não existe", async () => {
      const planilha = criar({ Pessoas: [["id", "nome", "cidade"], ["a1", "Ana", ""]] });
      await expect(
        planilha.atualizarVarios(pessoas, [
          { id: "a1", dados: { nome: "Mudou" } },
          { id: "zz", dados: { nome: "X" } },
        ]),
      ).rejects.toBeInstanceOf(RegistroNaoEncontrado);
      expect((await planilha.listar(pessoas))[0].nome).toBe("Ana");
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
