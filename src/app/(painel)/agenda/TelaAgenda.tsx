"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Formulario } from "@/componentes/Formulario";
import { Icone } from "@/componentes/Icone";
import type { EventoAgenda } from "@/lib/agenda/tipos";
import { formatarData } from "@/lib/formato";
import { nomeDaPessoa } from "@/modulos/atividades";
import {
  CORES_MARCADOR,
  MAXIMO_AVISOS,
  PRESETS_AVISO,
  UNIDADES_AVISO,
  conflitos,
  corDoMarcador,
  descreverAvisos,
  descreverQuando,
  diaCurto,
  eventosDoDia,
  normalizarAvisos,
  pessoaDoEmail,
  type Dose,
  type EstadoMedicacao,
  type Marcador,
  type Medicacao,
} from "@/modulos/agenda";
import { somarDias, somarMeses } from "@/modulos/casal-calculo";
import { nomeDoMes } from "../casal/componentes";
import {
  excluirDoseAcao,
  excluirEventoAcao,
  excluirMarcadorAcao,
  registrarDoseAcao,
  salvarEventoAcao,
  salvarMarcadorAcao,
  salvarMedicacaoAcao,
} from "./acoes";

const DIAS_SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];

/** Cores fixas (não dá para escolher num marcador). */
const COR_PESSOA = { pedro: "var(--salvia)", sophia: "var(--rose)", outro: "var(--texto-suave)" } as const;
const COR_MEDICACAO = "var(--dourado)";

/** Cor do evento: a do marcador escolhido; sem marcador, a de quem marcou. */
function corDoEvento(e: EventoAgenda, marcadores: Marcador[]): string {
  if (e.tipo === "medicacao") return COR_MEDICACAO;
  const m = marcadores.find((x) => x.id === e.marcador);
  return m ? corDoMarcador(m.cor)!.hex : COR_PESSOA[pessoaDoEmail(e.autor)];
}

type FormAberto = { tipo: "novo"; data: string } | { tipo: "editar"; evento: EventoAgenda } | null;

export function TelaAgenda({
  eventos,
  hoje,
  mes,
  diaInicial,
  email,
  medicacao,
  estado,
  doses,
  marcadores: marcadoresIniciais,
}: {
  eventos: EventoAgenda[];
  hoje: string;
  mes: string;
  diaInicial: string;
  email: string;
  medicacao: Medicacao | null;
  estado: EstadoMedicacao | null;
  doses: Dose[];
  marcadores: Marcador[];
}) {
  const [dia, setDia] = useState(diaInicial);
  // Marcador criado no formulário entra na lista na hora, sem esperar a página recarregar.
  const [marcadores, setMarcadores] = useState(marcadoresIniciais);
  useEffect(() => setMarcadores(marcadoresIniciais), [marcadoresIniciais]);
  const aoCriarMarcador = (m: Marcador) =>
    setMarcadores((lista) => [...lista.filter((x) => x.id !== m.id), m].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")));
  const [formulario, setFormulario] = useState<FormAberto>(null);
  const areaFormulario = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (formulario) areaFormulario.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [formulario]);

  const doDia = eventosDoDia(eventos, dia);
  const proximos = eventos.filter((e) => (e.dataFim || e.data) >= hoje && e.data <= somarDias(hoje, 60)).slice(0, 20);

  return (
    <div className="agenda">
      <section className="cartao agenda-mes">
        <Calendario eventos={eventos} marcadores={marcadores} mes={mes} hoje={hoje} dia={dia} aoEscolher={setDia} />
        <Legenda marcadores={marcadores} />
      </section>

      <section className="cartao agenda-dia" aria-live="polite">
        <div className="titulo-grupo-linha">
          <h2 className="titulo-grupo">{dia === hoje ? "Hoje" : diaCurto(dia)}</h2>
          <button type="button" className="secundario botao-pequeno" onClick={() => setFormulario({ tipo: "novo", data: dia })}>
            <Icone nome="mais" tamanho={16} /> Marcar neste dia
          </button>
        </div>
        {doDia.length === 0 ? (
          <p className="texto-suave">Nada marcado em {formatarData(dia)}. Dia livre!</p>
        ) : (
          <ListaEventos eventos={doDia} marcadores={marcadores} aoEditar={(e) => setFormulario({ tipo: "editar", evento: e })} />
        )}
      </section>

      <div ref={areaFormulario} className="agenda-formulario">
        {formulario ? (
          <section className="cartao">
            <div className="titulo-grupo-linha">
              <h2 className="titulo-grupo">{formulario.tipo === "novo" ? "Marcar evento" : "Editar evento"}</h2>
              <button type="button" className="botao-icone" aria-label="Fechar" onClick={() => setFormulario(null)}>
                <Icone nome="fechar" tamanho={18} />
              </button>
            </div>
            <FormularioEvento
              key={formulario.tipo === "novo" ? `novo-${formulario.data}` : formulario.evento.id}
              eventos={eventos}
              marcadores={marcadores}
              aoCriarMarcador={aoCriarMarcador}
              hoje={hoje}
              dataInicial={formulario.tipo === "novo" ? formulario.data : formulario.evento.data}
              evento={formulario.tipo === "editar" ? formulario.evento : undefined}
            />
          </section>
        ) : (
          <button type="button" className="agenda-novo" onClick={() => setFormulario({ tipo: "novo", data: dia >= hoje ? dia : hoje })}>
            <Icone nome="mais" tamanho={18} /> Marcar evento
          </button>
        )}
      </div>

      <CartaoMedicacao medicacao={medicacao} estado={estado} doses={doses} hoje={hoje} email={email} />

      <CartaoMarcadores marcadores={marcadores} aoCriar={aoCriarMarcador} />

      <section className="cartao agenda-proximos">
        <h2 className="titulo-grupo">Próximos 60 dias</h2>
        {proximos.length === 0 ? (
          <p className="texto-suave">Nenhum compromisso marcado.</p>
        ) : (
          <ListaEventos eventos={proximos} marcadores={marcadores} comData aoEditar={(e) => setFormulario({ tipo: "editar", evento: e })} />
        )}
      </section>
    </div>
  );
}

// ---------- calendário ----------

function Calendario({
  eventos,
  marcadores,
  mes,
  hoje,
  dia,
  aoEscolher,
}: {
  eventos: EventoAgenda[];
  marcadores: Marcador[];
  mes: string;
  hoje: string;
  dia: string;
  aoEscolher: (d: string) => void;
}) {
  const dias = useMemo(() => {
    const primeiro = `${mes}-01`;
    const semana = new Date(`${primeiro}T12:00:00Z`).getUTCDay();
    const inicio = somarDias(primeiro, -semana);
    const ultimo = somarDias(`${somarMeses(mes, 1)}-01`, -1);
    const lista: string[] = [];
    for (let d = inicio; d <= ultimo || lista.length % 7 !== 0; d = somarDias(d, 1)) lista.push(d);
    return lista;
  }, [mes]);

  return (
    <>
      <div className="agenda-mes-topo">
        <Link href={`?mes=${somarMeses(mes, -1)}`} className="botao-icone" aria-label="Mês anterior" scroll={false}>
          <Icone nome="voltar" tamanho={18} />
        </Link>
        <h2>{nomeDoMes(mes)}</h2>
        <Link href={`?mes=${somarMeses(mes, 1)}`} className="botao-icone" aria-label="Próximo mês" scroll={false}>
          <Icone nome="seta" tamanho={18} />
        </Link>
      </div>
      <div className="agenda-grade" role="grid" aria-label={`Calendário de ${nomeDoMes(mes)}`}>
        {DIAS_SEMANA.map((d, i) => (
          <span key={i} className="agenda-semana" aria-hidden="true">
            {d}
          </span>
        ))}
        {dias.map((d) => {
          const doDia = eventosDoDia(eventos, d);
          const cores = [...new Set(doDia.map((e) => corDoEvento(e, marcadores)))];
          const classes = [
            "agenda-celula",
            d.slice(0, 7) !== mes && "fora-do-mes",
            d === hoje && "hoje",
            d === dia && "escolhido",
            doDia.length > 0 && "ocupado",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              key={d}
              type="button"
              className={classes}
              aria-pressed={d === dia}
              aria-label={`${diaCurto(d)}${doDia.length ? `, ${doDia.length} evento${doDia.length > 1 ? "s" : ""}` : ""}`}
              onClick={() => aoEscolher(d)}
            >
              <span className="agenda-numero">{Number(d.slice(8))}</span>
              <span className="agenda-pontos" aria-hidden="true">
                {cores.slice(0, 4).map((cor) => (
                  <i key={cor} className="ponto" style={{ background: cor }} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Legenda({ marcadores }: { marcadores: Marcador[] }) {
  return (
    <p className="agenda-legenda">
      <span>
        <i className="ponto ponto-pedro" /> Pedro
      </span>
      <span>
        <i className="ponto ponto-sophia" /> Sophia
      </span>
      <span>
        <i className="ponto ponto-medicacao" /> Medicação
      </span>
      {marcadores.map((m) => (
        <span key={m.id}>
          <i className="ponto" style={{ background: corDoMarcador(m.cor)!.hex }} /> {m.nome}
        </span>
      ))}
    </p>
  );
}

// ---------- lista ----------

function EtiquetaMarcador({ marcador }: { marcador: Marcador }) {
  return (
    <span className="etiqueta-marcador" style={{ "--cor-marcador": corDoMarcador(marcador.cor)!.hex } as React.CSSProperties}>
      {marcador.nome}
    </span>
  );
}

/** Bolinha com a inicial de quem marcou (cores fixas de Pedro e Sophia). */
function MarcadorAutor({ evento }: { evento: EventoAgenda }) {
  if (evento.tipo === "medicacao") {
    return (
      <span className="marcador marcador-medicacao" title="Medicação">
        <Icone nome="remedio" tamanho={14} />
      </span>
    );
  }
  const pessoa = pessoaDoEmail(evento.autor);
  const nome = evento.autor ? nomeDaPessoa(evento.autor) : "Agenda";
  return (
    <span className={`marcador marcador-${pessoa}`} title={`Marcado por ${nome}`}>
      {nome.charAt(0)}
    </span>
  );
}

function ListaEventos({
  eventos,
  marcadores,
  comData = false,
  aoEditar,
}: {
  eventos: EventoAgenda[];
  marcadores: Marcador[];
  comData?: boolean;
  aoEditar: (e: EventoAgenda) => void;
}) {
  return (
    <ul className="agenda-lista">
      {eventos.map((e) => {
        const nome = e.autor ? nomeDaPessoa(e.autor) : "";
        const marcador = marcadores.find((m) => m.id === e.marcador);
        return (
          <li key={e.id} className="agenda-evento" style={{ borderLeftColor: corDoEvento(e, marcadores) }}>
            <MarcadorAutor evento={e} />
            <span className="agenda-evento-texto">
              <strong>
                {e.titulo}
                {marcador && <EtiquetaMarcador marcador={marcador} />}
              </strong>
              <small>
                {comData ? descreverQuando(e) : e.inicio ? `${e.inicio}${e.fim ? `–${e.fim}` : ""}` : e.dataFim > e.data ? descreverQuando(e) : "Dia inteiro"}
                {e.local ? ` · ${e.local}` : ""}
              </small>
              {e.tipo === "evento" && (
                <small className="texto-suave">
                  {nome ? `Marcado por ${nome}` : "Marcado na agenda"} · 🔔 {descreverAvisos(e.avisos)}
                  {e.repete ? " · se repete" : ""}
                </small>
              )}
            </span>
            {e.tipo === "medicacao" ? (
              <a href="#medicacao" className="botao-icone" aria-label="Ver a medicação">
                <Icone nome="seta" tamanho={16} />
              </a>
            ) : (
              <span className="agenda-evento-acoes">
                <button type="button" className="botao-icone" aria-label={`Editar ${e.titulo}`} onClick={() => aoEditar(e)}>
                  <Icone nome="editar" tamanho={16} />
                </button>
                <form
                  action={excluirEventoAcao}
                  onSubmit={(ev) => {
                    const pergunta = e.repete ? `Desmarcar só esta vez de "${e.titulo}"?` : `Desmarcar "${e.titulo}"?`;
                    if (!confirm(pergunta)) ev.preventDefault();
                  }}
                >
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="titulo" value={e.titulo} />
                  <input type="hidden" name="data" value={e.data} />
                  <button type="submit" className="botao-icone" aria-label={`Desmarcar ${e.titulo}`}>
                    <Icone nome="lixeira" tamanho={16} />
                  </button>
                </form>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// ---------- formulário do evento ----------

type Unidade = (typeof UNIDADES_AVISO)[number]["id"];
interface AvisoPersonalizado {
  quantidade: string;
  unidade: Unidade;
}

/** 1440 → { quantidade: "1", unidade: "dias" } (a maior unidade que divide certinho). */
function separarAviso(minutos: number): AvisoPersonalizado {
  const unidade = [...UNIDADES_AVISO].reverse().find((u) => minutos % u.minutos === 0 && minutos > 0) ?? UNIDADES_AVISO[0];
  return { quantidade: String(minutos / unidade.minutos), unidade: unidade.id };
}

function FormularioEvento({
  eventos,
  marcadores,
  aoCriarMarcador,
  hoje,
  dataInicial,
  evento,
}: {
  eventos: EventoAgenda[];
  marcadores: Marcador[];
  aoCriarMarcador: (m: Marcador) => void;
  hoje: string;
  dataInicial: string;
  evento?: EventoAgenda;
}) {
  const avisosIniciais = evento?.avisos ?? PRESETS_AVISO.find((p) => p.id === "1d1h")!.minutos;
  const presetInicial = PRESETS_AVISO.find((p) => p.minutos.join(",") === avisosIniciais.join(","))?.id ?? "personalizado";

  const [data, setData] = useState(dataInicial);
  const [dataFim, setDataFim] = useState(evento && evento.dataFim > evento.data ? evento.dataFim : "");
  const [diaInteiro, setDiaInteiro] = useState(evento ? !evento.inicio : false);
  const [variosDias, setVariosDias] = useState(Boolean(evento && evento.dataFim > evento.data));
  const [preset, setPreset] = useState(presetInicial);
  const [marcador, setMarcador] = useState(evento?.marcador ?? "");
  const [criandoMarcador, setCriandoMarcador] = useState(false);
  const [personalizados, setPersonalizados] = useState<AvisoPersonalizado[]>(
    presetInicial === "personalizado" && avisosIniciais.length ? avisosIniciais.map(separarAviso) : [{ quantidade: "1", unidade: "dias" }],
  );

  const minutosPersonalizados = normalizarAvisos(
    personalizados.map((p) => Number(p.quantidade.replace(",", ".")) * (UNIDADES_AVISO.find((u) => u.id === p.unidade)?.minutos ?? 1)),
  );
  const avisos = preset === "personalizado" ? minutosPersonalizados : PRESETS_AVISO.find((p) => p.id === preset)!.minutos;

  const ocupados = data
    ? conflitos(
        eventos.filter((e) => e.tipo === "evento"),
        data,
        variosDias ? dataFim : "",
        evento?.id,
      )
    : [];

  const mudarPersonalizado = (i: number, p: Partial<AvisoPersonalizado>) =>
    setPersonalizados((lista) => lista.map((x, k) => (k === i ? { ...x, ...p } : x)));

  return (
    <Formulario acao={salvarEventoAcao} rotuloBotao={evento ? "Salvar evento" : "Marcar evento"} className="formulario formulario-evento">
      {evento && <input type="hidden" name="id" value={evento.id} />}
      {evento && <input type="hidden" name="autor_original" value={evento.autor} />}
      <input type="hidden" name="avisos" value={avisos.join(",")} />
      <input type="hidden" name="marcador" value={marcadores.some((m) => m.id === marcador) ? marcador : ""} />
      <label>
        O quê
        <input name="titulo" required defaultValue={evento?.titulo} placeholder="ex.: Jantar com os pais, Prova do vestido" />
      </label>
      <div className="campos-lado">
        <label>
          {variosDias ? "Do dia" : "Dia"}
          <input name="data" type="date" required value={data} onChange={(e) => setData(e.target.value)} />
        </label>
        {variosDias ? (
          <label>
            Até o dia
            <input name="data_fim" type="date" min={data} value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
          </label>
        ) : (
          !diaInteiro && (
            <label>
              Horário
              <input name="inicio" type="time" required defaultValue={evento?.inicio || ""} />
            </label>
          )
        )}
      </div>
      {variosDias && !diaInteiro && (
        <div className="campos-lado">
          <label>
            Começa às
            <input name="inicio" type="time" required defaultValue={evento?.inicio || ""} />
          </label>
          <label>
            Termina às <span className="opcional">opcional</span>
            <input name="fim" type="time" defaultValue={evento?.fim || ""} />
          </label>
        </div>
      )}
      {!variosDias && !diaInteiro && (
        <label>
          Termina às <span className="opcional">opcional</span>
          <input name="fim" type="time" defaultValue={evento?.fim || ""} />
        </label>
      )}
      <div className="agenda-opcoes">
        <label className="caixa">
          <input type="checkbox" name="dia_inteiro" checked={diaInteiro} onChange={(e) => setDiaInteiro(e.target.checked)} /> Dia inteiro
        </label>
        <label className="caixa">
          <input type="checkbox" checked={variosDias} onChange={(e) => setVariosDias(e.target.checked)} /> Mais de um dia
        </label>
      </div>

      {ocupados.length > 0 && (
        <p className="aviso-conflito" role="status">
          <Icone nome="alerta" tamanho={16} />
          <span>
            {data < hoje ? "Essa data já passou. " : ""}Nessa data já tem:{" "}
            {ocupados.map((e, i) => (
              <span key={e.id}>
                {i > 0 && ", "}
                <strong>{e.titulo}</strong> ({e.autor ? nomeDaPessoa(e.autor) : "agenda"}
                {e.inicio ? `, ${e.inicio}` : ""})
              </span>
            ))}
          </span>
        </p>
      )}

      <fieldset className="agenda-marcadores">
        <legend>Marcador de cor</legend>
        <div className="fichas" role="group" aria-label="Marcador de cor">
          <button type="button" className="ficha" aria-pressed={!marcador} onClick={() => setMarcador("")}>
            <i className="ponto" style={{ background: COR_PESSOA[pessoaDoEmail(evento?.autor ?? "")] }} /> Cor de quem marcou
          </button>
          {marcadores.map((m) => (
            <button key={m.id} type="button" className="ficha" aria-pressed={marcador === m.id} onClick={() => setMarcador(m.id)}>
              <i className="ponto" style={{ background: corDoMarcador(m.cor)!.hex }} /> {m.nome}
            </button>
          ))}
          {!criandoMarcador && (
            <button type="button" className="ficha" onClick={() => setCriandoMarcador(true)}>
              <Icone nome="mais" tamanho={14} /> Novo marcador
            </button>
          )}
        </div>
        {criandoMarcador && (
          <NovoMarcador
            aoCancelar={() => setCriandoMarcador(false)}
            aoCriar={(m) => {
              aoCriarMarcador(m);
              setMarcador(m.id);
              setCriandoMarcador(false);
            }}
          />
        )}
      </fieldset>

      <label>
        Onde <span className="opcional">opcional</span>
        <input name="local" defaultValue={evento?.local} />
      </label>

      <fieldset className="agenda-avisos">
        <legend>Avisar os dois</legend>
        <div className="fichas" role="group" aria-label="Quando avisar">
          {PRESETS_AVISO.map((p) => (
            <button key={p.id} type="button" className="ficha" aria-pressed={preset === p.id} onClick={() => setPreset(p.id)}>
              {p.rotulo}
            </button>
          ))}
          <button type="button" className="ficha" aria-pressed={preset === "personalizado"} onClick={() => setPreset("personalizado")}>
            Personalizado
          </button>
        </div>
        {preset === "personalizado" && (
          <div className="agenda-personalizado">
            {personalizados.map((p, i) => (
              <div key={i} className="agenda-aviso-linha">
                <span className="texto-suave">Aviso {i + 1}</span>
                <input
                  aria-label={`Quantidade do aviso ${i + 1}`}
                  inputMode="numeric"
                  value={p.quantidade}
                  onChange={(e) => mudarPersonalizado(i, { quantidade: e.target.value.replace(/[^\d]/g, "") })}
                />
                <select aria-label={`Unidade do aviso ${i + 1}`} value={p.unidade} onChange={(e) => mudarPersonalizado(i, { unidade: e.target.value as Unidade })}>
                  {UNIDADES_AVISO.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.rotulo} antes
                    </option>
                  ))}
                </select>
                {personalizados.length > 1 && (
                  <button
                    type="button"
                    className="botao-icone"
                    aria-label={`Tirar o aviso ${i + 1}`}
                    onClick={() => setPersonalizados((l) => l.filter((_, k) => k !== i))}
                  >
                    <Icone nome="fechar" tamanho={16} />
                  </button>
                )}
              </div>
            ))}
            {personalizados.length < MAXIMO_AVISOS && (
              <button
                type="button"
                className="secundario botao-pequeno"
                onClick={() => setPersonalizados((l) => [...l, { quantidade: "1", unidade: "horas" }])}
              >
                <Icone nome="mais" tamanho={14} /> Mais um aviso
              </button>
            )}
          </div>
        )}
        <p className="texto-suave">
          {avisos.length === 0 ? "Sem aviso antes do evento." : `Os dois recebem: ${descreverAvisos(avisos)}.`}
          {diaInteiro && avisos.length > 0 ? " Em evento de dia inteiro, conta a partir das 9h." : ""}
        </p>
      </fieldset>

      <label>
        Observação <span className="opcional">opcional</span>
        <textarea name="observacao" rows={2} defaultValue={evento?.observacao} />
      </label>
    </Formulario>
  );
}

// ---------- medicação ----------

function CartaoMedicacao({
  medicacao,
  estado,
  doses,
  hoje,
  email,
}: {
  medicacao: Medicacao | null;
  estado: EstadoMedicacao | null;
  doses: Dose[];
  hoje: string;
  email: string;
}) {
  if (!medicacao || !estado) {
    return (
      <section className="cartao agenda-medicacao" id="medicacao">
        <h2 className="titulo-grupo">
          <Icone nome="remedio" tamanho={18} /> Medicação
        </h2>
        <p className="texto-suave">
          Controle da medicação que se repete (ex.: a cada 2 semanas): lembrete no dia para os dois, aviso se atrasar, as
          próximas doses na agenda e o histórico de quando tomou.
        </p>
        <FormularioMedicacao hoje={hoje} email={email} />
      </section>
    );
  }

  const { proxima, diasAte } = estado;
  const situacao =
    diasAte > 1
      ? { classe: "bom", titulo: `Próxima dose em ${diasAte} dias`, texto: diaCurto(proxima) }
      : diasAte === 1
        ? { classe: "atencao", titulo: "Próxima dose amanhã", texto: diaCurto(proxima) }
        : diasAte === 0
          ? { classe: "atencao", titulo: "Hoje é dia da dose", texto: `Lembrete às ${medicacao.horario}` }
          : {
              classe: "negativo",
              titulo: `Atrasada há ${-diasAte === 1 ? "1 dia" : `${-diasAte} dias`}`,
              texto: `Era ${diaCurto(proxima)}. Já tomou? Registre abaixo.`,
            };

  return (
    <section className="cartao agenda-medicacao" id="medicacao">
      <h2 className="titulo-grupo">
        <Icone nome="remedio" tamanho={18} /> {medicacao.nome}
      </h2>
      <div className={`medicacao-situacao faixa-fundo-${situacao.classe}`}>
        <strong>{situacao.titulo}</strong>
        <span>{situacao.texto}</span>
      </div>
      <p className="texto-suave">
        A cada {medicacao.intervaloDias} dias · lembrete às {medicacao.horario} para os dois
        {diasAte < 0 ? " · avisa de novo a cada dia de atraso" : ""}.
      </p>

      <Formulario acao={registrarDoseAcao} rotuloBotao="Tomei" className="formulario formulario-dose">
        <label>
          Quando tomou
          <input name="data" type="date" defaultValue={hoje} max={hoje} required />
        </label>
      </Formulario>

      {doses.length > 0 && (
        <>
          <h3 className="titulo-grupo medicacao-historico-titulo">Histórico</h3>
          <ul className="medicacao-historico">
            {doses.map((d) => (
              <li key={d.id}>
                <span>
                  <strong>{diaCurto(d.data)}</strong>
                  <small className="texto-suave">registrado por {nomeDaPessoa(d.registradoPor)}</small>
                </span>
                <form
                  action={excluirDoseAcao}
                  onSubmit={(ev) => {
                    if (!confirm(`Apagar o registro de ${formatarData(d.data)}?`)) ev.preventDefault();
                  }}
                >
                  <input type="hidden" name="id" value={d.id} />
                  <button type="submit" className="botao-icone" aria-label={`Apagar o registro de ${formatarData(d.data)}`}>
                    <Icone nome="lixeira" tamanho={15} />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </>
      )}

      <details className="editar-recolhido">
        <summary>Ajustar medicação</summary>
        <FormularioMedicacao hoje={hoje} email={email} medicacao={medicacao} temDoses={doses.length > 0} />
      </details>
    </section>
  );
}

function FormularioMedicacao({
  hoje,
  email,
  medicacao,
  temDoses = false,
}: {
  hoje: string;
  email: string;
  medicacao?: Medicacao;
  temDoses?: boolean;
}) {
  const sugestao = pessoaDoEmail(email) === "pedro" || pessoaDoEmail(email) === "sophia" ? "Medicação da Sophia" : "Medicação";
  return (
    <Formulario acao={salvarMedicacaoAcao} rotuloBotao={medicacao ? "Salvar" : "Começar o controle"} className="formulario">
      <label>
        Nome
        <input name="nome" required defaultValue={medicacao?.nome ?? sugestao} />
      </label>
      <div className="campos-lado">
        <label>
          A cada (dias)
          <input name="intervalo" type="number" min={1} max={365} required defaultValue={medicacao?.intervaloDias ?? 14} />
        </label>
        <label>
          Lembrete às
          <input name="horario" type="time" required defaultValue={medicacao?.horario ?? "09:00"} />
        </label>
      </div>
      {!temDoses && (
        <label>
          Próxima dose
          <input name="primeira_dose" type="date" required defaultValue={medicacao?.primeiraDose ?? hoje} />
        </label>
      )}
      {temDoses && <input type="hidden" name="primeira_dose" value={medicacao?.primeiraDose || hoje} />}
      <p className="texto-suave">
        {temDoses
          ? "A próxima dose é contada a partir da última registrada."
          : "Se ela tomou hoje, use a data de daqui a 2 semanas (ou registre a dose de hoje em \"Tomei\" depois)."}
      </p>
    </Formulario>
  );
}

// ---------- marcadores de cor ----------

/** Nome + cor. As cores de Pedro, Sophia e da medicação não aparecem para escolher. */
function NovoMarcador({ aoCriar, aoCancelar }: { aoCriar: (m: Marcador) => void; aoCancelar?: () => void }) {
  const [nome, setNome] = useState("");
  const [cor, setCor] = useState<string>(CORES_MARCADOR[0].id);
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();

  const criar = () =>
    iniciar(async () => {
      const r = await salvarMarcadorAcao({ nome, cor });
      if (r.erro || !r.marcador) {
        setErro(r.erro ?? "Não deu para salvar o marcador.");
        return;
      }
      setErro("");
      setNome("");
      aoCriar(r.marcador);
    });

  return (
    <div className="novo-marcador">
      <label>
        Nome do marcador
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="ex.: Casamento, Saúde, Família"
          maxLength={40}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              criar();
            }
          }}
        />
      </label>
      <div className="paleta" role="radiogroup" aria-label="Cor do marcador">
        {CORES_MARCADOR.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={cor === c.id}
            aria-label={c.nome}
            title={c.nome}
            className="paleta-cor"
            style={{ background: c.hex }}
            onClick={() => setCor(c.id)}
          />
        ))}
      </div>
      <p className="texto-suave">Sálvia, rosé e dourado ficam reservados para Pedro, Sophia e a medicação.</p>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      <div className="novo-marcador-acoes">
        {aoCancelar && (
          <button type="button" className="secundario botao-pequeno" onClick={aoCancelar}>
            Cancelar
          </button>
        )}
        <button type="button" className="botao-pequeno" disabled={salvando || !nome.trim()} onClick={criar}>
          {salvando ? "Salvando…" : "Criar marcador"}
        </button>
      </div>
    </div>
  );
}

function CartaoMarcadores({ marcadores, aoCriar }: { marcadores: Marcador[]; aoCriar: (m: Marcador) => void }) {
  return (
    <section className="cartao agenda-marcadores-cartao">
      <details className="editar-recolhido">
        <summary>
          Marcadores de cor {marcadores.length > 0 && <span className="texto-suave">({marcadores.length})</span>}
        </summary>
        <p className="texto-suave">
          Para separar os tipos de compromisso (ex.: Casamento, Saúde, Família). Sem marcador, o evento fica com a cor de
          quem marcou. A cor também aparece no Google Agenda.
        </p>
        {marcadores.length > 0 && (
          <ul className="lista-marcadores">
            {marcadores.map((m) => (
              <li key={m.id}>
                <span>
                  <i className="ponto" style={{ background: corDoMarcador(m.cor)!.hex }} /> {m.nome}
                </span>
                <form
                  action={excluirMarcadorAcao}
                  onSubmit={(ev) => {
                    if (!confirm(`Apagar o marcador "${m.nome}"? Os eventos com ele voltam para a cor de quem marcou.`)) {
                      ev.preventDefault();
                    }
                  }}
                >
                  <input type="hidden" name="id" value={m.id} />
                  <button type="submit" className="botao-icone" aria-label={`Apagar o marcador ${m.nome}`}>
                    <Icone nome="lixeira" tamanho={15} />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <NovoMarcador aoCriar={aoCriar} />
      </details>
    </section>
  );
}
