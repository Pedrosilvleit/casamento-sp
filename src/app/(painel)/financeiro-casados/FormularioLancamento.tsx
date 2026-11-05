"use client";

import { Formulario } from "@/componentes/Formulario";
import type { Lancamento } from "@/modulos/financeiro-casados";
import { salvarLancamento } from "./acoes";

export function FormularioLancamento({
  lancamento,
  categorias,
  hoje,
}: {
  lancamento?: Lancamento;
  categorias: string[];
  hoje: string;
}) {
  return (
    <Formulario acao={salvarLancamento} rotuloBotao={lancamento ? "Salvar lançamento" : "Adicionar lançamento"}>
      {lancamento && <input type="hidden" name="id" value={lancamento.id} />}
      <label>
        Tipo
        <select name="tipo" defaultValue={lancamento?.tipo ?? "saida"}>
          <option value="saida">Saída (gasto)</option>
          <option value="entrada">Entrada</option>
        </select>
      </label>
      <label>
        Descrição
        <input name="descricao" defaultValue={lancamento?.descricao} required placeholder="ex.: Aluguel" />
      </label>
      <label>
        Valor (R$)
        <input
          name="valor"
          inputMode="decimal"
          required
          placeholder="ex.: 1800,00"
          defaultValue={lancamento ? lancamento.valor.toFixed(2).replace(".", ",") : ""}
        />
      </label>
      <label>
        Data
        <input name="data" type="date" defaultValue={lancamento?.data ?? hoje} required />
      </label>
      <label>
        Categoria
        <input
          name="categoria"
          list="categorias"
          defaultValue={lancamento?.categoria}
          placeholder="ex.: mercado, aluguel"
          autoComplete="off"
        />
        <datalist id="categorias">
          {categorias.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
    </Formulario>
  );
}
