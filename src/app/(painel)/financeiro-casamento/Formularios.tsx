"use client";

import { Formulario } from "@/componentes/Formulario";
import { CATEGORIAS_CASAMENTO, type Contrato, type Pagamento } from "@/modulos/financeiro-casamento";
import { salvarContrato, salvarPagamento, salvarTetoAcao } from "./acoes";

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
        Situação
        <select name="situacao" defaultValue={contrato?.situacao ?? "em_aberto"}>
          <option value="em_aberto">Em aberto</option>
          <option value="planejado">Planejado (ainda sem contrato)</option>
          <option value="quitado">Quitado</option>
        </select>
      </label>
      <label>
        Categoria <span className="opcional">opcional</span>
        <input name="categoria" list="categorias-casamento" defaultValue={contrato?.categoria} placeholder="ex.: Buffet & Festa" />
        <datalist id="categorias-casamento">
          {CATEGORIAS_CASAMENTO.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
      <div className="campos-lado">
        <label>
          Valor total (R$)
          <input
            name="valor_total"
            inputMode="decimal"
            defaultValue={contrato && contrato.valorTotal > 0 ? paraCampo(contrato.valorTotal) : ""}
            placeholder="ex.: 52000,00"
          />
        </label>
        <label>
          Valor orçado / estimado (R$)
          <input
            name="valor_orcado"
            inputMode="decimal"
            defaultValue={contrato && contrato.valorOrcado > 0 ? paraCampo(contrato.valorOrcado) : ""}
            placeholder="ex.: 55000,00"
          />
        </label>
      </div>
      <p className="texto-suave">
        Planejado: basta o valor estimado; o valor total entra quando fechar o contrato. Sem valor orçado, a meta é o
        próprio valor do contrato.
      </p>
      <label>
        Prazo para quitar
        <input name="prazo" type="date" defaultValue={contrato?.prazo} />
      </label>
      <label>
        Observação
        <textarea name="observacao" rows={2} defaultValue={contrato?.observacao} />
      </label>
    </Formulario>
  );
}

/** Teto global do casamento (0 ou vazio = sem teto: a meta passa a ser a soma do orçado). */
export function FormularioTeto({ teto }: { teto: number }) {
  return (
    <Formulario acao={salvarTetoAcao} rotuloBotao="Salvar teto" className="formulario cartao">
      <label>
        Teto do casamento (R$)
        <input
          name="teto_casamento"
          inputMode="decimal"
          defaultValue={teto > 0 ? paraCampo(teto) : ""}
          placeholder="ex.: 90000,00"
        />
      </label>
      <p className="texto-suave">Deixe vazio para usar a soma do orçado como meta.</p>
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
