"use client";

import { useState } from "react";
import { Formulario } from "@/componentes/Formulario";
import { ehReservado, NOME_RESERVADO, type Convidado } from "@/modulos/convidados";
import { NOVA_FAMILIA } from "@/modulos/familias";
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
  const [familia, setFamilia] = useState(convidado?.familiaId ?? familiaInicial);
  const [reservado, setReservado] = useState(false);

  // Vaga reservada já cadastrada: só a observação pode mudar.
  if (convidado && ehReservado(convidado)) {
    return (
      <Formulario acao={salvarConvidado} rotuloBotao="Salvar observação" className="formulario cartao">
        <input type="hidden" name="id" value={convidado.id} />
        {voltarPara && <input type="hidden" name="voltar" value={voltarPara} />}
        <p className="aviso-reservado">
          <span className="marca-reservado">{NOME_RESERVADO}</span>
          Vaga reservada para alguém que ainda não sabemos quem é. Só a observação pode ser
          alterada. Quando souberem quem é, exclua esta vaga e adicione a pessoa.
        </p>
        <label>
          Observação
          <textarea
            name="observacao"
            rows={3}
            defaultValue={convidado.observacao}
            placeholder="ex.: esperando o ok da mãe da Sophia"
          />
        </label>
      </Formulario>
    );
  }

  return (
    <Formulario
      acao={salvarConvidado}
      rotuloBotao={convidado ? "Salvar alterações" : reservado ? "Adicionar vaga reservada" : "Adicionar convidado"}
      className="formulario cartao"
    >
      {convidado && <input type="hidden" name="id" value={convidado.id} />}
      {voltarPara && <input type="hidden" name="voltar" value={voltarPara} />}

      <label className={`opcao-reservado${convidado ? " desligada" : ""}`}>
        <input
          type="checkbox"
          name="reservado"
          value="sim"
          checked={reservado}
          disabled={Boolean(convidado)}
          onChange={(e) => setReservado(e.target.checked)}
        />
        <span>
          <strong>Vaga reservada</strong>
          <small>
            {convidado
              ? "Quem já está cadastrado não pode virar reservado. Para reservar, exclua este convidado e adicione uma nova vaga marcando esta opção."
              : `Ainda não sabemos quem é (esperando o ok dos pais). Entra na lista como “${NOME_RESERVADO}”.`}
          </small>
        </span>
      </label>

      <label>
        Nome
        {reservado ? (
          <input key="reservado" value={NOME_RESERVADO} disabled className="campo-reservado" aria-readonly="true" />
        ) : (
          <input key="nome" name="nome" defaultValue={convidado?.nome} required autoComplete="off" placeholder="Nome e sobrenome" />
        )}
      </label>

      <fieldset className="escolha">
        <legend>Idade</legend>
        <label>
          <input type="radio" name="tipo" value="adulto" defaultChecked={convidado?.tipo !== "crianca"} />
          <span>
            <strong>Adulto</strong>
            <small>Mais de 10 anos · paga</small>
          </span>
        </label>
        <label>
          <input type="radio" name="tipo" value="crianca" defaultChecked={convidado?.tipo === "crianca"} />
          <span>
            <strong>Criança</strong>
            <small>Até 10 anos · não paga</small>
          </span>
        </label>
      </fieldset>

      <label className="opcao-fornecedor">
        <input type="checkbox" name="fornecedor" value="sim" defaultChecked={convidado?.fornecedor} />
        <span>
          <strong>Fornecedor</strong>
          <small>Vaga de fornecedor (fotógrafo, cerimonial, banda…). Conta como convidado normal.</small>
        </span>
      </label>

      <label>
        Família
        <select name="familia_id" value={familia} onChange={(e) => setFamilia(e.target.value)}>
          <option value="">Sem família</option>
          {familias.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
          <option value={NOVA_FAMILIA}>+ Criar nova família…</option>
        </select>
      </label>

      {familia === NOVA_FAMILIA && (
        <div className="subformulario">
          <label>
            Nome da nova família
            <input name="nova_familia_nome" required autoComplete="off" placeholder="ex.: Família Medeiros" />
          </label>
          <label>
            Lado
            <select name="nova_familia_lado" defaultValue="ambos">
              <option value="sophia">Lado da Sophia</option>
              <option value="pedro">Lado do Pedro</option>
              <option value="ambos">Dos dois</option>
            </select>
          </label>
        </div>
      )}

      <label>
        Observação <span className="opcional">opcional</span>
        <textarea
          name="observacao"
          rows={2}
          defaultValue={convidado?.observacao}
          placeholder="ex.: vegetariana, vem de outra cidade…"
        />
      </label>
    </Formulario>
  );
}
