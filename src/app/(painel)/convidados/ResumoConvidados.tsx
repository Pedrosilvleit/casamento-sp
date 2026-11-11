import type { CSSProperties } from "react";
import { Icone } from "@/componentes/Icone";
import { CAPACIDADE_CONTRATADA, type Totais } from "@/modulos/convidados";

/** A partir de quantos % da capacidade a linha avisa que está quase cheia. */
const QUASE_CHEIO = 0.9;

const pct = (parte: number, todo: number) => `${todo > 0 ? (parte / todo) * 100 : 0}%`;

type Estado = "folga" | "quase" | "extra" | "lotado";

function estadoDas(ocupadas: number, capacidade: number, limite: number): Estado {
  if (ocupadas >= limite) return "lotado";
  if (ocupadas >= capacidade) return "extra";
  if (ocupadas >= capacidade * QUASE_CHEIO) return "quase";
  return "folga";
}

/**
 * Resumo da lista: a linha de vagas (só pagantes, ou seja, adultos que não disseram "não vou")
 * com a margem extra de até 15%, e os dois blocos Adultos e Crianças.
 */
export function ResumoConvidados({ totais }: { totais: Totais }) {
  return (
    <>
      <LinhaVagas totais={totais} />
      <div className="blocos">
        <div className="bloco bloco-adulto">
          <span className="bloco-rotulo">Adultos</span>
          <strong>{totais.adultos}</strong>
          <span className="bloco-nota">pagam · mais de 10 anos</span>
        </div>
        <div className="bloco bloco-crianca">
          <span className="bloco-rotulo">Crianças</span>
          <strong>{totais.criancas}</strong>
          <span className="bloco-nota">não pagam · até 10 anos</span>
        </div>
      </div>
    </>
  );
}

/**
 * A linha de vagas: pagantes contra o contrato, com a margem extra de até 15%.
 * Usada em Convidados e no Início. `semCartao` tira a moldura (quando já está dentro de um cartão).
 */
export function LinhaVagas({
  totais,
  semCartao = false,
  comNota = true,
  compacta = false,
}: {
  totais: Totais;
  semCartao?: boolean;
  comNota?: boolean;
  /** Sem o número grande (quando o total de pagantes já aparece logo acima, como no Início). */
  compacta?: boolean;
}) {
  const capacidade = CAPACIDADE_CONTRATADA;
  const limite = totais.limiteMaximo;
  const ocupadas = totais.pagantesOcupandoVaga;
  const escala = Math.max(limite, ocupadas);
  const estado = estadoDas(ocupadas, capacidade, limite);

  // Passou do contrato: a cor vai do amarelo (200) ao vermelho (230, o máximo de 15%).
  const avanco = Math.min(1, totais.extrasUsados / Math.max(1, totais.extrasPermitidos));
  const corExtra = { "--avanco-extra": `${Math.round(avanco * 100)}%` } as CSSProperties;

  return (
    <>
      <section
        className={`${semCartao ? "" : "cartao "}vagas vagas-${estado}`}
        style={corExtra}
        aria-label="Vagas do buffet"
      >
        <div className="vagas-topo">
          {compacta ? (
            <div>
              <span className="rotulo">Vagas do buffet</span>
              <p className="vagas-resumo">
                <strong className="vagas-ocupadas">{ocupadas}</strong> de {capacidade} ocupadas
              </p>
            </div>
          ) : (
            <div>
              <span className="rotulo">Pagantes na lista</span>
              <p className="vagas-numero">
                <span className="vagas-ocupadas">{ocupadas}</span>
                <small> de {capacidade}</small>
              </p>
            </div>
          )}
          <div className="selos">
            <span className="selo">
              {estado === "lotado" || estado === "extra" ? (
                <>
                  <Icone nome="alerta" tamanho={15} />
                  {totais.extrasUsados > 0 ? `Contrato + ${totais.extrasUsados}` : "Contrato cheio"}
                </>
              ) : (
                <>
                  {totais.vagasRestantes} {totais.vagasRestantes === 1 ? "vaga livre" : "vagas livres"}
                </>
              )}
            </span>
            <span className="selo selo-extra" title="Margem de 10% a 15% além do contrato, porque nem todo convidado vai">
              {totais.extrasDisponiveis > 0
                ? `+${totais.extrasDisponiveis} ${totais.extrasDisponiveis === 1 ? "extra" : "extras"} de ${totais.extrasPermitidos}`
                : `Limite de ${limite} atingido`}
            </span>
          </div>
        </div>

        <div className="barra-area">
          <div
            className="barra"
            role="img"
            aria-label={`${totais.pagantesConfirmados} confirmados e ${totais.pagantesPendentes} sem resposta; contrato de ${capacidade}, máximo de ${limite} com a margem extra`}
          >
            <span className="barra-zona-extra" style={{ left: pct(capacidade, escala), width: pct(limite - capacidade, escala) }} />
            <span className="barra-confirmados" style={{ width: pct(totais.pagantesConfirmados, escala) }} />
            <span className="barra-pendentes" style={{ width: pct(totais.pagantesPendentes, escala) }} />
            <span className="barra-limite" style={{ left: pct(capacidade, escala) }} />
          </div>
          <div className="barra-escala" aria-hidden="true">
            <span style={{ left: 0 }}>0</span>
            <span style={{ left: pct(capacidade, escala) }}>{capacidade}</span>
            <span style={{ right: 0 }}>{limite}</span>
          </div>
        </div>

        <ul className="legenda">
          <li>
            <i className="ponto ponto-confirmado" />
            <strong>{totais.pagantesConfirmados}</strong> confirmados
          </li>
          <li>
            <i className="ponto ponto-pendente" />
            <strong>{totais.pagantesPendentes}</strong> sem resposta
          </li>
          {totais.vagasRestantes > 0 && (
            <li>
              <i className="ponto ponto-livre" />
              <strong>{totais.vagasRestantes}</strong> livres
            </li>
          )}
          <li>
            <i className="ponto ponto-extra" />
            <strong>{totais.extrasDisponiveis}</strong> extras
          </li>
        </ul>
        {comNota && <p className="vagas-nota">
          Só entra na conta quem paga (adultos, mais de 10 anos). Dá para passar de {capacidade} em
          até 15% ({limite}), porque nem todo convidado vai.
          {totais.naoVao > 0 && ` ${totais.naoVao} disseram que não vão e liberaram a vaga.`}
          {totais.reservados > 0 &&
            ` ${totais.reservados} ${totais.reservados === 1 ? "vaga está reservada" : "vagas estão reservadas"} (RESERVADO), esperando o ok dos pais.`}
          {totais.fornecedores > 0 &&
            ` ${totais.fornecedores} ${totais.fornecedores === 1 ? "vaga é de fornecedor" : "vagas são de fornecedores"}.`}
        </p>}
      </section>
    </>
  );
}
