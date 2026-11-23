"use client";

import { useState, useTransition } from "react";
import { formatarData } from "@/lib/formato";
import {
  BUSCA_MINIMA,
  type ConviteEncontrado,
  type GrupoConvite,
  type Resposta,
  type ResultadoBusca,
  type ResumoResposta,
} from "@/modulos/convite";
import { abrirGrupo, buscarNome, enviarResposta } from "./acoes";
import { Caligrafia } from "./Ornamentos";

type Etapa =
  | { tipo: "busca" }
  | { tipo: "grupo"; id: string; grupo: GrupoConvite }
  | { tipo: "enviado"; id: string; grupo: GrupoConvite; resumo: ResumoResposta };

const FALHA = "Não conseguimos falar com o servidor agora. Confira a internet e tente de novo.";

/**
 * Confirmação de presença: 1) o convidado busca o nome e vê o convite com a família;
 * 2) responde por cada um; 3) agradecimento.
 */
export function Confirmacao({
  grupoInicial,
  linkAgenda,
}: {
  grupoInicial: { id: string; grupo: GrupoConvite } | null;
  linkAgenda: string;
}) {
  const [etapa, setEtapa] = useState<Etapa>(grupoInicial ? { tipo: "grupo", ...grupoInicial } : { tipo: "busca" });

  /** O endereço guarda o convite escolhido (?c=…): recarregar a página volta para ele. */
  function lembrar(id: string | null) {
    try {
      const url = new URL(location.href);
      if (id) url.searchParams.set("c", id);
      else url.searchParams.delete("c");
      history.replaceState(null, "", url);
    } catch {
      // sem histórico: segue sem lembrar
    }
  }

  return (
    <div className="rsvp">
      {etapa.tipo === "busca" && (
        <Busca
          onAbrir={(id, grupo) => {
            lembrar(id);
            setEtapa({ tipo: "grupo", id, grupo });
          }}
        />
      )}
      {etapa.tipo === "grupo" && (
        <Grupo
          key={etapa.id}
          id={etapa.id}
          grupo={etapa.grupo}
          onVoltar={() => {
            lembrar(null);
            setEtapa({ tipo: "busca" });
          }}
          onEnviado={(resumo, grupo) => setEtapa({ tipo: "enviado", id: etapa.id, grupo, resumo })}
        />
      )}
      {etapa.tipo === "enviado" && (
        <Obrigado
          resumo={etapa.resumo}
          linkAgenda={linkAgenda}
          onMudar={() => setEtapa({ tipo: "grupo", id: etapa.id, grupo: etapa.grupo })}
        />
      )}
    </div>
  );
}

// ---------- 1. busca ----------

function Busca({ onAbrir }: { onAbrir: (id: string, grupo: GrupoConvite) => void }) {
  const [busca, setBusca] = useState("");
  const [resultado, setResultado] = useState<ResultadoBusca | null>(null);
  const [erro, setErro] = useState("");
  const [abrindo, setAbrindo] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  async function abrir(id: string) {
    const grupo = await abrirGrupo(id);
    if (grupo) onAbrir(id, grupo);
    else setErro("Não encontramos este convite. Busque de novo.");
  }

  function buscar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    iniciar(async () => {
      try {
        const r = await buscarNome(busca);
        setResultado(r);
        // Um convite só: já abre, com a família inteira.
        if (r.tipo === "achou" && r.convites.length === 1) await abrir(r.convites[0].id);
      } catch {
        setErro(FALHA);
      }
    });
  }

  function escolher(c: ConviteEncontrado) {
    setErro("");
    setAbrindo(c.id);
    iniciar(async () => {
      try {
        await abrir(c.id);
      } catch {
        setErro(FALHA);
      } finally {
        setAbrindo(null);
      }
    });
  }

  return (
    <div className="rsvp-passo">
      <form className="rsvp-busca" onSubmit={buscar} role="search">
        <label htmlFor="rsvp-nome">Seu nome e sobrenome</label>
        <div className="rsvp-busca-linha">
          <input
            id="rsvp-nome"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Como está no convite"
            autoComplete="name"
            enterKeyHint="search"
            minLength={BUSCA_MINIMA}
            required
          />
          <button type="submit" className="cv-botao" disabled={pendente}>
            {pendente && !abrindo ? <span className="rsvp-girando" aria-label="Buscando" /> : "Buscar"}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="rsvp-resultado">
        {erro && <p className="rsvp-aviso rsvp-aviso-erro">{erro}</p>}
        {resultado?.tipo === "curta" && <p className="rsvp-aviso">Digite pelo menos {BUSCA_MINIMA} letras.</p>}
        {resultado?.tipo === "nenhum" && (
          <p className="rsvp-aviso">
            Não encontramos esse nome. Tente o primeiro nome e o sobrenome, ou fale com os noivos.
          </p>
        )}
        {resultado?.tipo === "muitos" && <p className="rsvp-aviso">Encontramos muitos convites. Digite também o sobrenome.</p>}
        {resultado?.tipo === "achou" && resultado.convites.length > 1 && (
          <>
            <p className="rsvp-instrucao">Qual é o seu convite?</p>
            <ul className="rsvp-convites">
              {resultado.convites.map((c, i) => (
                <li key={c.id} style={{ animationDelay: `${i * 70}ms` }}>
                  <button type="button" onClick={() => escolher(c)} disabled={pendente}>
                    <span className="rsvp-convite-texto">
                      <strong>{c.familia || c.nomes[0]}</strong>
                      {(c.familia || c.nomes.length > 1) && <span>{c.nomes.join(" · ")}</span>}
                    </span>
                    {abrindo === c.id ? <span className="rsvp-girando" aria-label="Abrindo" /> : <span className="rsvp-seta" aria-hidden="true" />}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

// ---------- 2. quem vai ----------

function Grupo({
  id,
  grupo,
  onVoltar,
  onEnviado,
}: {
  id: string;
  grupo: GrupoConvite;
  onVoltar: () => void;
  onEnviado: (resumo: ResumoResposta, grupo: GrupoConvite) => void;
}) {
  const [respostas, setRespostas] = useState<Record<string, Resposta | undefined>>(() =>
    Object.fromEntries(grupo.membros.map((m) => [m.id, m.presenca === "pendente" ? undefined : m.presenca])),
  );
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  const jaRespondeu = grupo.membros.find((m) => m.presenca !== "pendente" && m.dataResposta);
  const faltam = grupo.membros.filter((m) => !respostas[m.id]).length;
  const varios = grupo.membros.length > 1;

  function marcarTodos(r: Resposta) {
    setRespostas(Object.fromEntries(grupo.membros.map((m) => [m.id, r])));
  }

  function confirmar() {
    setErro("");
    iniciar(async () => {
      try {
        const r = await enviarResposta(id, respostas as Record<string, Resposta>);
        if ("erro" in r) {
          setErro(r.erro);
          return;
        }
        onEnviado(r.resumo, {
          ...grupo,
          membros: grupo.membros.map((m) => ({ ...m, presenca: respostas[m.id]!, dataResposta: "hoje" })),
        });
      } catch {
        setErro(FALHA);
      }
    });
  }

  return (
    <div className="rsvp-passo">
      <div className="rsvp-cabecalho">
        <p className="rsvp-familia">
          <Caligrafia texto={grupo.familia || grupo.membros[0].nome} />
        </p>
        {varios && <p className="rsvp-quantos">{grupo.membros.length} pessoas neste convite</p>}
      </div>
      {jaRespondeu && (
        <p className="rsvp-aviso">
          {jaRespondeu.dataResposta === "hoje"
            ? "Resposta enviada. Se precisar, altere e envie de novo."
            : `Resposta recebida em ${formatarData(jaRespondeu.dataResposta)}. Se precisar, altere abaixo.`}
        </p>
      )}

      <ul className="rsvp-membros">
        {grupo.membros.map((m, i) => {
          const r = respostas[m.id];
          return (
            <li key={m.id} data-resposta={r ?? "pendente"} style={{ animationDelay: `${i * 70}ms` }}>
              <span className="rsvp-membro-nome">
                {m.nome}
                {m.tipo === "crianca" && <small>criança</small>}
              </span>
              <div className="rsvp-escolha" role="radiogroup" aria-label={`Presença de ${m.nome}`}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={r === "confirmado"}
                  onClick={() => setRespostas((a) => ({ ...a, [m.id]: "confirmado" }))}
                >
                  Confirmo
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={r === "nao_vai"}
                  onClick={() => setRespostas((a) => ({ ...a, [m.id]: "nao_vai" }))}
                >
                  Não poderei
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {varios && (
        <p className="rsvp-todos">
          <button type="button" onClick={() => marcarTodos("confirmado")}>
            Confirmar todos
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => marcarTodos("nao_vai")}>
            Nenhum poderá ir
          </button>
        </p>
      )}

      <div aria-live="polite">{erro && <p className="rsvp-aviso rsvp-aviso-erro">{erro}</p>}</div>

      <button type="button" className="cv-botao rsvp-enviar" disabled={faltam > 0 || pendente} onClick={confirmar}>
        {pendente ? <span className="rsvp-girando" aria-label="Enviando" /> : "Enviar resposta"}
      </button>
      {faltam > 0 && (
        <p className="rsvp-falta">
          {varios ? `Falta responder por ${faltam} ${faltam === 1 ? "pessoa" : "pessoas"}` : "Escolha uma opção acima"}
        </p>
      )}
      <button type="button" className="rsvp-link" onClick={onVoltar}>
        Não é o meu convite
      </button>
    </div>
  );
}

// ---------- 3. obrigado ----------

function Obrigado({ resumo, linkAgenda, onMudar }: { resumo: ResumoResposta; linkAgenda: string; onMudar: () => void }) {
  const algumVai = resumo.vao > 0;
  return (
    <div className="rsvp-passo rsvp-obrigado">
      <svg className="rsvp-check" viewBox="0 0 52 52" aria-hidden="true">
        <circle cx="26" cy="26" r="24" pathLength={1} />
        <path d="M16 27l7 7 14-15" pathLength={1} />
      </svg>
      {algumVai ? (
        <>
          <h3>Obrigado!</h3>
          <p className="rsvp-obrigado-texto">
            {resumo.vao === 1 ? "Presença confirmada" : `${resumo.vao} presenças confirmadas`}
            {resumo.naoVao > 0 && ` e ${resumo.naoVao} ${resumo.naoVao === 1 ? "ausência avisada" : "ausências avisadas"}`}.
            <br />
            Será uma alegria celebrar com você.
          </p>
          <a className="cv-botao cv-botao-contorno" href={linkAgenda} target="_blank" rel="noreferrer">
            Adicionar à agenda
          </a>
        </>
      ) : (
        <>
          <h3>Obrigado por avisar</h3>
          <p className="rsvp-obrigado-texto">Sentiremos sua falta. Obrigado pelo carinho.</p>
        </>
      )}
      <button type="button" className="rsvp-link" onClick={onMudar}>
        Alterar resposta
      </button>
    </div>
  );
}
