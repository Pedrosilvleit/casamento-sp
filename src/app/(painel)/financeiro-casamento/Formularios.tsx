"use client";

import { Formulario } from "@/componentes/Formulario";
import type { Contrato, Pagamento } from "@/modulos/financeiro-casamento";
import { salvarContrato, salvarPagamento } from "./acoes";

/** Valor para o campo de texto no formato brasileiro: 3093.31 → "3093,31". */
const paraCampo = (valor?: number) => (valor === undefined ? "" : valor.toFixed(2).replace(".", ","));

export function FormularioContrato({ contrato }: { contrato?: Contrato }) {
  return (
    <Formulario
      acao={salvarContrato}
      rotuloBotao={contrato ? "Salvar contrato" : "Criar contrato"}
      className="formulario cartao"
    >
      {contrato && <input type="hidden" name="id" value={contrato.id} />}
      <label>
        Nome
        <input name="nome" defaultValue={contrato?.nome} required placeholder="ex.: Fotógrafo" />
      </label>
      <label>
        Valor total (R$)
        <input
          name="valor_total"
          inputMode="decimal"
          defaultValue={paraCampo(contrato?.valorTotal)}
          required
          placeholder="ex.: 52000,00"
        />
      </label>
      <label>
        Prazo para quitar
        <input name="prazo" type="date" defaultValue={contrato?.prazo} required />
      </label>
      <label>
        Situação
        <select name="situacao" defaultValue={contrato?.situacao ?? "em_aberto"}>
          <option value="em_aberto">Em aberto</option>
          <option value="quitado">Quitado</option>
        </select>
      </label>
      <label>
        Observação
        <textarea name="observacao" rows={2} defaultValue={contrato?.observacao} />
      </label>
    </Formulario>
  );
}

export function FormularioPagamento({
  contratoId,
  contratos,
  pagamento,
  hoje,
}: {
  /** Contrato fixo. Sem ele, o formulário mostra a lista `contratos` para escolher. */
  contratoId?: string;
  contratos?: { id: string; nome: string }[];
  pagamento?: Pagamento;
  hoje: string;
}) {
  return (
    <Formulario
      acao={salvarPagamento}
      rotuloBotao={pagamento ? "Salvar pagamento" : "Registrar pagamento"}
      className="formulario cartao"
    >
      {pagamento && <input type="hidden" name="id" value={pagamento.id} />}
      {contratoId ? (
        <input type="hidden" name="contrato_id" value={contratoId} />
      ) : (
        <label>
          Contrato
          <select name="contrato_id" required defaultValue="">
            <option value="" disabled>
              Escolha o contrato…
            </option>
            {(contratos ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Data
        <input name="data" type="date" defaultValue={pagamento?.data ?? hoje} required />
      </label>
      <label>
        Valor (R$)
        <input
          name="valor"
          inputMode="decimal"
          defaultValue={paraCampo(pagamento?.valor)}
          required
          placeholder="ex.: 3700,00"
        />
      </label>
      <label>
        Tipo
        <select name="tipo" defaultValue={pagamento?.tipo ?? "parcela"}>
          <option value="parcela">Parcela</option>
          <option value="entrada">Entrada</option>
        </select>
      </label>
      <label>
        Observação
        <input name="observacao" defaultValue={pagamento?.observacao} />
      </label>
    </Formulario>
  );
}
