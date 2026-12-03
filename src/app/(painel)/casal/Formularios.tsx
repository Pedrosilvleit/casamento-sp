"use client";

import { useState } from "react";
import { Formulario } from "@/componentes/Formulario";
import { lerValor } from "@/lib/formato";
import type { DadosCiclo } from "@/modulos/casal-ciclo";
import { AvisoAporte, useCiclo } from "./CartaoCiclo";
import type { Categoria, ContaFixa, Investimento, LancamentoCasal } from "@/modulos/casal";
import {
  adicionarMovimentoAcao,
  salvarCategoriaAcao,
  salvarConfigAcao,
  salvarFixoAcao,
  salvarInvestimentoAcao,
  salvarLancamentoAcao,
} from "./acoes";

type Tipo = "entrada" | "saida";
const campoValor = (v?: number) => (v === undefined || v === 0 ? "" : v.toFixed(2).replace(".", ","));

function EscolhaTipo({ tipo, aoMudar }: { tipo: Tipo; aoMudar: (t: Tipo) => void }) {
  return (
    <fieldset className="escolha escolha-tipo">
      <legend>Tipo</legend>
      <label>
        <input type="radio" name="tipo" value="saida" checked={tipo === "saida"} onChange={() => aoMudar("saida")} />
        <span>
          <strong>Gasto</strong>
          <small>saiu dinheiro</small>
        </span>
      </label>
      <label>
        <input type="radio" name="tipo" value="entrada" checked={tipo === "entrada"} onChange={() => aoMudar("entrada")} />
        <span>
          <strong>Entrada</strong>
          <small>entrou dinheiro</small>
        </span>
      </label>
    </fieldset>
  );
}

function SelecaoCategoria({ categorias, tipo, valor }: { categorias: Categoria[]; tipo: Tipo; valor?: string }) {
  const doTipo = categorias.filter((c) => c.tipo === tipo);
  const diario = doTipo.filter((c) => c.diario);
  const outras = doTipo.filter((c) => !c.diario);
  return (
    <label>
      Categoria
      <select name="categoria_id" required key={tipo} defaultValue={doTipo.some((c) => c.id === valor) ? valor : ""}>
        <option value="" disabled>
          Escolha…
        </option>
        {diario.length > 0 && (
          <optgroup label="Dia a dia (entra no diário)">
            {diario.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </optgroup>
        )}
        {outras.length > 0 && (
          <optgroup label={tipo === "entrada" ? "Entradas" : "Contas e outros gastos"}>
            {outras.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </label>
  );
}

export function FormularioLancamento({
  categorias,
  hoje,
  lancamento,
  inicial = {},
}: {
  categorias: Categoria[];
  hoje: string;
  lancamento?: LancamentoCasal;
  inicial?: { tipo?: Tipo; data?: string; valor?: number; categoriaId?: string; descricao?: string; fixoId?: string };
}) {
  const [tipo, setTipo] = useState<Tipo>(lancamento?.tipo ?? inicial.tipo ?? "saida");
  return (
    <Formulario
      acao={salvarLancamentoAcao}
      rotuloBotao={lancamento ? "Salvar alterações" : "Lançar"}
      className="formulario cartao"
    >
      {lancamento && <input type="hidden" name="id" value={lancamento.id} />}
      <input type="hidden" name="fixo_id" value={lancamento?.fixoId ?? inicial.fixoId ?? ""} />
      <EscolhaTipo tipo={tipo} aoMudar={setTipo} />
      <label>
        Valor (R$)
        <input
          name="valor"
          inputMode="decimal"
          required
          autoFocus={!lancamento}
          placeholder="ex.: 45,90"
          defaultValue={campoValor(lancamento?.valor ?? inicial.valor)}
        />
      </label>
      <SelecaoCategoria categorias={categorias} tipo={tipo} valor={lancamento?.categoriaId ?? inicial.categoriaId} />
      <label>
        Data
        <input name="data" type="date" required defaultValue={lancamento?.data ?? inicial.data ?? hoje} />
      </label>
      <label>
        Descrição <span className="opcional">opcional</span>
        <input name="descricao" defaultValue={lancamento?.descricao ?? inicial.descricao} placeholder="ex.: almoço, posto Shell…" />
      </label>
    </Formulario>
  );
}

export function FormularioConfig({ hoje, saldo, data }: { hoje: string; saldo?: number; data?: string }) {
  return (
    <Formulario acao={salvarConfigAcao} rotuloBotao="Salvar saldo inicial" className="formulario">
      <label>
        Saldo do casal (R$)
        <input name="saldo_inicial" inputMode="decimal" required placeholder="ex.: 2.500,00 (use − se estiver negativo)" defaultValue={saldo === undefined ? "" : saldo.toFixed(2).replace(".", ",")} />
      </label>
      <label>
        No começo do dia
        <input name="data_inicial" type="date" required defaultValue={data || hoje} />
      </label>
    </Formulario>
  );
}

export function FormularioFixo({ categorias, fixo, mesAtual }: { categorias: Categoria[]; fixo?: ContaFixa; mesAtual: string }) {
  const [tipo, setTipo] = useState<Tipo>(fixo?.tipo ?? "saida");
  return (
    <Formulario acao={salvarFixoAcao} rotuloBotao={fixo ? "Salvar conta fixa" : "Adicionar conta fixa"} className="formulario cartao">
      {fixo && <input type="hidden" name="id" value={fixo.id} />}
      <EscolhaTipo tipo={tipo} aoMudar={setTipo} />
      <label>
        Descrição
        <input name="descricao" required defaultValue={fixo?.descricao} placeholder={tipo === "entrada" ? "ex.: Salário Pedro" : "ex.: Aluguel, Internet"} />
      </label>
      <div className="campos-lado">
        <label>
          Valor (R$)
          <input name="valor" inputMode="decimal" required defaultValue={campoValor(fixo?.valor)} />
        </label>
        <label>
          Todo dia
          <input name="dia" type="number" min={1} max={31} required defaultValue={fixo?.dia ?? ""} />
        </label>
      </div>
      <SelecaoCategoria categorias={categorias} tipo={tipo} valor={fixo?.categoriaId} />
      <div className="campos-lado">
        <label>
          A partir de
          <input name="inicio" type="month" required defaultValue={fixo?.inicio ?? mesAtual} />
        </label>
        <label>
          Até <span className="opcional">opcional</span>
          <input name="fim" type="month" defaultValue={fixo?.fim} />
        </label>
      </div>
    </Formulario>
  );
}

export function FormularioCategoria({ categoria }: { categoria?: Categoria }) {
  const [tipo, setTipo] = useState<Tipo>(categoria?.tipo ?? "saida");
  return (
    <Formulario acao={salvarCategoriaAcao} rotuloBotao={categoria ? "Salvar categoria" : "Criar categoria"} className="formulario cartao">
      {categoria && <input type="hidden" name="id" value={categoria.id} />}
      <EscolhaTipo tipo={tipo} aoMudar={setTipo} />
      <label>
        Nome
        <input name="nome" required defaultValue={categoria?.nome} placeholder="ex.: Comida, Gasolina, Farmácia" />
      </label>
      {tipo === "saida" && (
        <label className="caixa">
          <input type="checkbox" name="diario" value="sim" defaultChecked={categoria?.diario ?? true} />
          É gasto do dia a dia (entra no diário)
        </label>
      )}
      <label>
        Média por mês (R$) <span className="opcional">quanto vocês gastam com isso num mês</span>
        <input name="media_mensal" inputMode="decimal" defaultValue={campoValor(categoria?.mediaMensal)} placeholder="ex.: 900,00" />
      </label>
    </Formulario>
  );
}

export function FormularioInvestimento({ investimento }: { investimento?: Investimento }) {
  return (
    <Formulario acao={salvarInvestimentoAcao} rotuloBotao={investimento ? "Salvar" : "Cadastrar investimento"} className="formulario cartao">
      {investimento && <input type="hidden" name="id" value={investimento.id} />}
      <label>
        Nome
        <input name="nome" required defaultValue={investimento?.nome} placeholder="ex.: Caixinha Nubank, CDB, Tesouro Selic" />
      </label>
      <div className="campos-lado">
        <label>
          Tipo <span className="opcional">opcional</span>
          <input name="tipo_investimento" defaultValue={investimento?.tipo} placeholder="ex.: Renda fixa" />
        </label>
        <label>
          Rende % ao mês <span className="opcional">opcional</span>
          <input name="taxa_mensal" inputMode="decimal" defaultValue={investimento?.taxaMensal ? String(investimento.taxaMensal).replace(".", ",") : ""} placeholder="ex.: 0,9" />
        </label>
      </div>
      <label>
        Para que é este dinheiro
        <select name="finalidade" defaultValue={investimento?.finalidade ?? "casamento"}>
          <option value="casamento">Casamento</option>
          <option value="a_decidir">A decidir</option>
          <option value="outros">Outros</option>
        </select>
      </label>
      <label>
        Observação <span className="opcional">opcional</span>
        <input name="observacao" defaultValue={investimento?.observacao} />
      </label>
    </Formulario>
  );
}

export function FormularioMovimento({
  investimentoId,
  hoje,
  dadosCiclo,
}: {
  investimentoId: string;
  hoje: string;
  /** Mostra, enquanto digita, se o aporte deixa a conta abaixo da reserva ou negativa no ciclo do dia escolhido. */
  dadosCiclo: DadosCiclo;
}) {
  const [tipo, setTipo] = useState("aporte");
  const [valor, setValor] = useState("");
  const [data, setData] = useState(hoje);
  const ciclo = useCiclo(dadosCiclo, hoje, data);
  let numero = 0;
  try {
    numero = valor.trim() ? lerValor(valor) : 0;
  } catch {
    numero = 0;
  }
  return (
    <Formulario acao={adicionarMovimentoAcao} rotuloBotao="Registrar" className="formulario formulario-compacto">
      <input type="hidden" name="investimento_id" value={investimentoId} />
      <label>
        O que foi
        <select name="tipo_movimento" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="aporte">Guardei (aporte) — sai do saldo</option>
          <option value="resgate">Resgatei — volta para o saldo</option>
          <option value="saldo">Atualizar saldo atual (rendimento)</option>
        </select>
      </label>
      <div className="campos-lado">
        <label>
          Valor (R$)
          <input name="valor" inputMode="decimal" required value={valor} onChange={(e) => setValor(e.target.value)} />
        </label>
        <label>
          Data
          <input name="data" type="date" required value={data} onChange={(e) => setData(e.target.value)} />
        </label>
      </div>
      {tipo === "aporte" && <AvisoAporte ciclo={ciclo} valor={numero} />}
      <input type="hidden" name="observacao" value="" />
    </Formulario>
  );
}
