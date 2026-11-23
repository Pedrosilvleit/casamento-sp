"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { formatarData } from "@/lib/formato";
import {
  BUSCA_MINIMA,
  type ConviteEncontrado,
  type GrupoConvite,
  type ModoBusca,
  type Resposta,
  type ResultadoBusca,
  type ResumoResposta,
} from "@/modulos/convite";
import { abrirGrupo, buscarNome, enviarResposta } from "./acoes";
import { MOMENTO_CONFIRMOU, tocarMusica } from "./musica";
import { Caligrafia } from "./Ornamentos";

type Etapa =
  | { tipo: "busca" }
  /** `rolar`: veio de uma escolha na lista, então a tela desce até a confirmação. */
  | { tipo: "grupo"; id: string; grupo: GrupoConvite; rolar?: boolean }
  | { tipo: "enviado"; id: string; grupo: GrupoConvite; resumo: ResumoResposta };

/** Espera depois da última letra antes de buscar (não consulta a planilha a cada tecla). */
const ESPERA_DIGITACAO_MS = 350;

const FALHA = "Não conseguimos falar com o servidor agora. Confira a internet e tente de novo.";

/**
 * Confirmação de presença:
 * 1) o convidado busca pelo nome (responde só por ele) ou pela família (responde por todos);
 * 2) responde, logo abaixo da busca; 3) agradecimento.
 * A busca fica sempre à vista e livre: mexer nela fecha o convite aberto e volta para a lista.
 */
export function Confirmacao({
  grupoInicial,
  linkAgenda,
}: {
  grupoInicial: { id: string; grupo: GrupoConvite } | null;
  linkAgenda: string;
}) {
  const [etapa, setEtapa] = useState<Etapa>(grupoInicial ? { tipo: "grupo", ...grupoInicial } : { tipo: "busca" });
  // O que está digitado e o modo ficam aqui: continuam iguais depois de abrir, enviar e voltar.
  const [busca, setBusca] = useState("");
  const [modo, setModo] = useState<ModoBusca>("nome");

  /** O endereço guarda o convite da família (?c=…): recarregar a página volta para ele. */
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

  /** Mexeu na busca (digitou, apagou, trocou o modo): fecha o convite aberto e volta para a lista. */
  function editarBusca() {
    if (etapa.tipo !== "grupo") return;
    lembrar(null);
    setEtapa({ tipo: "busca" });
  }

  return (
    <div className="rsvp">
      {etapa.tipo !== "enviado" && (
        <Busca
          busca={busca}
          setBusca={setBusca}
          modo={modo}
          setModo={setModo}
          aberto={etapa.tipo === "grupo"}
          onEditar={editarBusca}
          onAbrir={(id, grupo) => {
            lembrar(grupo.individual ? null : id);
            setEtapa({ tipo: "grupo", id, grupo, rolar: true });
          }}
        />
      )}
      {etapa.tipo === "grupo" && (
        <Grupo
          key={`${etapa.id}-${etapa.grupo.individual}`}
          id={etapa.id}
          grupo={etapa.grupo}
          rolar={etapa.rolar === true}
          onVoltar={() => {
            lembrar(null);
            setBusca("");
            setEtapa({ tipo: "busca" });
            document.getElementById("rsvp-nome")?.focus();
          }}
          onFamilia={(grupo) => {
            lembrar(etapa.id);
            setEtapa({ tipo: "grupo", id: etapa.id, grupo });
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

const MODOS: Record<ModoBusca, { aba: string; rotulo: string; espaco: string; dica: string }> = {
  nome: {
    aba: "Por nome",
    rotulo: "Seu nome e sobrenome",
    espaco: "Seu Nome Aqui",
    dica: "Você confirma só a sua presença.",
  },
  familia: {
    aba: "Por família",
    rotulo: "Sobrenome da família",
    espaco: "Sua Família Aqui",
    dica: "Você confirma a presença de todos da família.",
  },
};

function Busca({
  busca,
  setBusca,
  modo,
  setModo,
  aberto,
  onEditar,
  onAbrir,
}: {
  busca: string;
  setBusca: (busca: string) => void;
  modo: ModoBusca;
  setModo: (modo: ModoBusca) => void;
  /** Há um convite aberto logo abaixo: a lista fica escondida até a pessoa mexer na busca. */
  aberto: boolean;
  onEditar: () => void;
  onAbrir: (id: string, grupo: GrupoConvite) => void;
}) {
  const [resultado, setResultado] = useState<ResultadoBusca | null>(null);
  const [erro, setErro] = useState("");
  const [abrindo, setAbrindo] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const [digitando, setDigitando] = useState(false);
  /** Só vale a resposta da busca mais recente (as antigas podem chegar depois). */
  const ultima = useRef(0);
  const textos = MODOS[modo];

  // A lista acompanha a digitação: busca um pouco depois da última letra.
  useEffect(() => {
    const termo = busca.trim();
    if (termo.replace(/\s/g, "").length < BUSCA_MINIMA) {
      ultima.current++;
      setResultado(null);
      setDigitando(false);
      return;
    }
    setDigitando(true);
    const vez = ++ultima.current;
    const t = window.setTimeout(async () => {
      try {
        const r = await buscarNome(termo, modo);
        if (vez !== ultima.current) return;
        setErro("");
        setResultado(r);
      } catch {
        if (vez === ultima.current) setErro(FALHA);
      } finally {
        if (vez === ultima.current) setDigitando(false);
      }
    }, ESPERA_DIGITACAO_MS);
    return () => window.clearTimeout(t);
  }, [busca, modo]);

  function trocarModo(novo: ModoBusca) {
    if (novo === modo) return;
    setModo(novo);
    setResultado(null);
    setErro("");
    onEditar();
    // a busca refaz sozinha, no modo novo, com o que já está digitado
  }

  async function abrir(id: string) {
    const grupo = await abrirGrupo(id, modo === "nome");
    if (grupo) onAbrir(id, grupo);
    else setErro("Não encontramos este convite. Busque de novo.");
  }

  /** Enter: busca na hora e, se achar um só, já abre. */
  function buscar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    const vez = ++ultima.current;
    setDigitando(false);
    iniciar(async () => {
      try {
        const r = await buscarNome(busca, modo);
        if (vez !== ultima.current) return;
        setResultado(r);
        // Um resultado só: já abre.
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

  // Convite aberto logo abaixo: a busca se recolhe numa linha com "Trocar" (continua livre para corrigir).
  if (aberto) {
    return (
      <p className="rsvp-busca-fechada">
        {busca.trim() ? (
          <span>
            Você procurou <strong>{busca.trim()}</strong>
          </span>
        ) : (
          <span>Não é o seu convite?</span>
        )}
        <button
          type="button"
          className="rsvp-link-texto"
          onClick={() => {
            onEditar();
            window.setTimeout(() => document.getElementById("rsvp-nome")?.focus(), 60);
          }}
        >
          {busca.trim() ? "Trocar" : "Procurar outro nome"}
        </button>
      </p>
    );
  }

  return (
    <div className="rsvp-passo">
      {/* Por nome | Por família: a pílula dourada desliza até a opção escolhida */}
      <div className="rsvp-modo" role="tablist" aria-label="Procurar" data-modo={modo}>
        <span className="rsvp-modo-pilula" aria-hidden="true" />
        {(Object.keys(MODOS) as ModoBusca[]).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={modo === m} onClick={() => trocarModo(m)}>
            {MODOS[m].aba}
          </button>
        ))}
      </div>

      <form className="rsvp-busca" onSubmit={buscar} role="search">
        <label htmlFor="rsvp-nome">{textos.rotulo}</label>
        <div className="rsvp-campo">
          <input
            id="rsvp-nome"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              onEditar();
            }}
            placeholder={textos.espaco}
            autoComplete={modo === "nome" ? "name" : "family-name"}
            enterKeyHint="search"
            required
          />
          {busca && (
            <button
              type="button"
              className="rsvp-limpar"
              aria-label="Apagar o que foi digitado"
              onClick={() => {
                setBusca("");
                onEditar();
                document.getElementById("rsvp-nome")?.focus();
              }}
            />
          )}
        </div>
        <p className="rsvp-dica">{textos.dica}</p>
        {/* Sem botão: a busca acontece enquanto digita (Enter também busca e abre se achar um só). */}
        <p className="rsvp-procurando" aria-live="polite">
          {(pendente && !abrindo) || digitando ? "Procurando…" : " "}
        </p>
      </form>

      {!aberto && (
      <div aria-live="polite" className="rsvp-resultado">
        {erro && <p className="rsvp-aviso rsvp-aviso-erro">{erro}</p>}
        {resultado?.tipo === "curta" && <p className="rsvp-aviso">Digite pelo menos {BUSCA_MINIMA} letras.</p>}
        {resultado?.tipo === "nenhum" && (
          <p className="rsvp-aviso">
            {modo === "nome" ? (
              <>
                Não encontramos esse nome. Confira a escrita ou{" "}
                <button type="button" className="rsvp-link-texto" onClick={() => trocarModo("familia")}>
                  procure pela família
                </button>
                .
              </>
            ) : (
              <>
                Não encontramos essa família. Tente só o sobrenome ou{" "}
                <button type="button" className="rsvp-link-texto" onClick={() => trocarModo("nome")}>
                  procure pelo seu nome
                </button>
                .
              </>
            )}
          </p>
        )}
        {resultado?.tipo === "muitos" && (
          <p className="rsvp-aviso">
            {modo === "nome" ? "Encontramos muitas pessoas. Digite também o sobrenome." : "Encontramos muitas famílias com esse nome. Digite o sobrenome completo (ex.: Silva Santos)."}
          </p>
        )}
        {/* Um resultado ou vários: a lista aparece enquanto digita (com um só, o Enter já abre). */}
        {resultado?.tipo === "achou" && (
          <>
            <p className="rsvp-instrucao">
              {resultado.convites.length === 1
                ? modo === "nome"
                  ? "É você?"
                  : "É a sua família?"
                : modo === "nome"
                  ? "Quem é você?"
                  : "Qual é a sua família?"}
            </p>
            <ul className="rsvp-convites">
              {resultado.convites.map((c, i) => (
                <li key={c.id} style={{ animationDelay: `${i * 70}ms` }}>
                  <button type="button" onClick={() => escolher(c)} disabled={pendente}>
                    <span className="rsvp-convite-texto">
                      {modo === "nome" ? (
                        <>
                          <strong>{c.nomes[0]}</strong>
                          {c.familia && <span>{c.familia}</span>}
                        </>
                      ) : (
                        <>
                          <strong>{c.familia || c.nomes[0]}</strong>
                          <span>
                            {c.familia
                              ? `${c.nomes.length} ${c.nomes.length === 1 ? "pessoa" : "pessoas"} · ${c.nomes.join(", ")}`
                              : "Convite individual"}
                          </span>
                        </>
                      )}
                    </span>
                    {abrindo === c.id ? <span className="rsvp-girando" aria-label="Abrindo" /> : <span className="rsvp-seta" aria-hidden="true" />}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      )}
    </div>
  );
}

// ---------- 2. quem vai ----------

function Grupo({
  id,
  grupo,
  rolar,
  onVoltar,
  onFamilia,
  onEnviado,
}: {
  id: string;
  grupo: GrupoConvite;
  rolar: boolean;
  onVoltar: () => void;
  onFamilia: (grupo: GrupoConvite) => void;
  onEnviado: (resumo: ResumoResposta, grupo: GrupoConvite) => void;
}) {
  const [respostas, setRespostas] = useState<Record<string, Resposta | undefined>>(() =>
    Object.fromEntries(grupo.membros.map((m) => [m.id, m.presenca === "pendente" ? undefined : m.presenca])),
  );
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  const topo = useRef<HTMLDivElement>(null);

  // Escolheu na lista: desce até o convite, que abre logo abaixo da busca.
  useEffect(() => {
    if (rolar) topo.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const jaRespondeu = grupo.membros.find((m) => m.presenca !== "pendente" && m.dataResposta);
  const faltam = grupo.membros.filter((m) => !respostas[m.id]).length;
  const varios = grupo.membros.length > 1;

  function marcarTodos(r: Resposta) {
    setRespostas(Object.fromEntries(grupo.membros.map((m) => [m.id, r])));
  }

  /** Busca por nome, mas quer responder por todos: abre a família inteira. */
  function abrirFamilia() {
    setErro("");
    iniciar(async () => {
      try {
        const familia = await abrirGrupo(id, false);
        if (familia) onFamilia(familia);
      } catch {
        setErro(FALHA);
      }
    });
  }

  function confirmar() {
    setErro("");
    // Alguém confirmou: a música vai para 1:34 (no toque, antes de esperar o servidor).
    if (Object.values(respostas).includes("confirmado")) tocarMusica(MOMENTO_CONFIRMOU);
    iniciar(async () => {
      try {
        const r = await enviarResposta(id, respostas as Record<string, Resposta>, grupo.individual);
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
    <div className="rsvp-passo rsvp-aberto" ref={topo}>
      <div className="cv-fio rsvp-fio" aria-hidden="true" />
      <div className="rsvp-cabecalho">
        <p className="rsvp-familia">
          <Caligrafia texto={grupo.individual ? grupo.membros[0].nome : grupo.familia || grupo.membros[0].nome} />
        </p>
        {varios && <p className="rsvp-quantos">{grupo.membros.length} pessoas neste convite</p>}
        {grupo.individual && <p className="rsvp-quantos">{grupo.familia}</p>}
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
      {grupo.individual && (
        <button type="button" className="rsvp-link" onClick={abrirFamilia} disabled={pendente}>
          Responder pela família toda
        </button>
      )}
      <button type="button" className="rsvp-link" onClick={onVoltar}>
        {grupo.individual ? "Não sou eu" : "Não é o meu convite"}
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
          <a className="cv-botao" href={linkAgenda} target="_blank" rel="noreferrer">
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
