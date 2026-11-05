"use client";

import { Formulario } from "@/componentes/Formulario";
import type { Familia } from "@/modulos/familias";
import { salvarFamilia } from "./acoes";

export function FormularioFamilia({ familia }: { familia?: Familia }) {
  return (
    <Formulario acao={salvarFamilia} rotuloBotao={familia ? "Salvar família" : "Criar família"}>
      {familia && <input type="hidden" name="id" value={familia.id} />}
      <label>
        Nome da família
        <input
          name="nome"
          defaultValue={familia?.nome}
          required
          placeholder="ex.: Medeiros"
          autoComplete="off"
        />
      </label>
      <label>
        Lado
        <select name="lado" defaultValue={familia?.lado ?? "ambos"}>
          <option value="sophia">Lado da Sophia</option>
          <option value="pedro">Lado do Pedro</option>
          <option value="ambos">Dos dois</option>
        </select>
      </label>
      <label>
        Observação
        <textarea name="observacao" rows={2} defaultValue={familia?.observacao} />
      </label>
    </Formulario>
  );
}
