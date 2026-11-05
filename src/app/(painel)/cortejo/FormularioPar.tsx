"use client";

import { Formulario } from "@/componentes/Formulario";
import type { Par } from "@/modulos/cortejo";
import { salvarPar } from "./acoes";

export function FormularioPar({ par, blocos }: { par?: Par; blocos: string[] }) {
  return (
    <Formulario acao={salvarPar} rotuloBotao={par ? "Salvar par" : "Adicionar ao cortejo"}>
      {par && <input type="hidden" name="id" value={par.id} />}
      <label>
        Bloco
        <input
          name="bloco"
          list="blocos"
          defaultValue={par?.bloco}
          required
          placeholder="ex.: Padrinhos"
          autoComplete="off"
        />
        <datalist id="blocos">
          {blocos.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
      </label>
      <label>
        Pessoa 1
        <input name="pessoa_1" defaultValue={par?.pessoa1} required autoComplete="off" />
      </label>
      <label>
        Pessoa 2 (opcional)
        <input name="pessoa_2" defaultValue={par?.pessoa2} autoComplete="off" />
      </label>
      <label>
        Observação
        <input name="observacao" defaultValue={par?.observacao} placeholder="ex.: (dourado), pétalas" />
      </label>
    </Formulario>
  );
}
