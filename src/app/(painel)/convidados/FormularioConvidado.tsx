"use client";

import { useState } from "react";
import { Formulario } from "@/componentes/Formulario";
import type { Convidado } from "@/modulos/convidados";
import { salvarConvidado } from "./acoes";

export interface OpcaoFamilia {
  id: string;
  nome: string;
}

export function FormularioConvidado({
  convidado,
  familias,
  familiaInicial = "",
  voltarPara,
}: {
  convidado?: Convidado;
  familias: OpcaoFamilia[];
  familiaInicial?: string;
  voltarPara?: string;
}) {
  const [tipo, setTipo] = useState(convidado?.tipo ?? "adulto");

  return (
    <Formulario acao={salvarConvidado} rotuloBotao={convidado ? "Salvar alterações" : "Adicionar convidado"}>
      {convidado && <input type="hidden" name="id" value={convidado.id} />}
      {voltarPara && <input type="hidden" name="voltar" value={voltarPara} />}

      <label>
        Nome
        <input name="nome" defaultValue={convidado?.nome} required autoComplete="off" />
      </label>

      <label>
        Tipo
        <select
          name="tipo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value === "crianca" ? "crianca" : "adulto")}
        >
          <option value="adulto">Adulto</option>
          <option value="crianca">Criança</option>
        </select>
      </label>

      {tipo === "crianca" && (
        <label className="caixa">
          <input
            type="checkbox"
            name="ate_10_anos"
            defaultChecked={convidado ? convidado.ate10Anos : true}
          />
          Até 10 anos (não paga)
        </label>
      )}

      <label>
        Família
        <select name="familia_id" defaultValue={convidado?.familiaId ?? familiaInicial}>
          <option value="">Sem família</option>
          {familias.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
      </label>

      <label>
        Observação
        <textarea name="observacao" rows={2} defaultValue={convidado?.observacao} />
      </label>
    </Formulario>
  );
}
