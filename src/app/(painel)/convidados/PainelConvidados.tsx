"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icone } from "@/componentes/Icone";
import {
  agruparPorFamilia,
  ehReservado,
  filtrarConvidados,
  type Convidado,
  type GrupoFamilia,
  type Presenca,
  type Tipo,
} from "@/modulos/convidados";
import { conviteDaFamilia } from "@/modulos/convite";
import { ROTULO_LADO, type Lado } from "@/modulos/familias";
import { LinkConvite } from "./LinkConvite";
import { AdicionarNaFamilia, type Candidato } from "../familias/AdicionarNaFamilia";
import { LinhaConvidado } from "./ListaConvidados";
import { Fichas as GrupoFichas } from "@/componentes/PilulaDeslizante";

export interface FamiliaResumida {
  id: string;
  nome: string;
  lado: Lado;
}

const OPCOES_PRESENCA: { valor: Presenca | ""; rotulo: string }[] = [
  { valor: "", rotulo: "Todos" },
  { valor: "confirmado", rotulo: "Confirmados" },
  { valor: "pendente", rotulo: "Pendentes" },
  { valor: "nao_vai", rotulo: "Não vão" },
];

const OPCOES_TIPO: { valor: Tipo | ""; rotulo: string }[] = [
  { valor: "", rotulo: "Todas as idades" },
  { valor: "adulto", rotulo: "Adultos" },
  { valor: "crianca", rotulo: "Crianças" },
];

function Fichas<T extends string>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
}: {
  rotulo: string;
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  aoMudar: (v: T) => void;
}) {
  return (
    <GrupoFichas rotulo={rotulo}>
      {opcoes.map((o) => (
        <button
          key={o.valor || "todos"}
          type="button"
          className="ficha"
          aria-pressed={valor === o.valor}
          onClick={() => aoMudar(o.valor)}
        >
          {o.rotulo}
        </button>
      ))}
    </GrupoFichas>
  );
}

function LinhaFamilia({
  grupo,
  lado,
  aberta,
  aoAlternar,
  totalNaFamilia,
  idConvite,
  candidatos,
}: {
  grupo: GrupoFamilia;
  lado?: Lado;
  aberta: boolean;
  aoAlternar: () => void;
  /** Quantos membros a família tem ao todo (sem filtro). */
  totalNaFamilia: number;
  /** Quem abre o link pessoal do convite da família (null: ninguém da família aparece no site). */
  idConvite: string | null;
  /** Quem pode entrar nesta família pela janela "Adicionar convidados". */
  candidatos: Candidato[];
}) {
  const confirmados = grupo.membros.filter((c) => c.presenca === "confirmado").length;
  const filtrado = grupo.membros.length !== totalNaFamilia;
  const idMembros = `familia-${grupo.familiaId}`;

  return (
    <li className={`grupo${aberta ? " grupo-aberto" : ""}`}>
      <button
        type="button"
        className="grupo-cabeca"
        aria-expanded={aberta}
        aria-controls={idMembros}
        onClick={aoAlternar}
      >
        <span className="grupo-inicial" aria-hidden="true">
          {grupo.nome.replace(/^fam[ií]lia\s+/i, "").charAt(0).toUpperCase()}
        </span>
        <span className="grupo-nome">
          <strong>{grupo.nome}</strong>
          <small>
            {lado && `${ROTULO_LADO[lado]} · `}
            {confirmados} de {grupo.membros.length} confirmado{grupo.membros.length === 1 ? "" : "s"}
          </small>
        </span>
        <span className="contador" title={`${totalNaFamilia} pessoas na família`}>
          {filtrado ? `${grupo.membros.length}/${totalNaFamilia}` : totalNaFamilia}
        </span>
        <Icone nome="seta" className="chevron" />
      </button>

      {/* Sempre na página, para abrir e fechar deslizando; fechada fica inerte (fora do teclado). */}
      <div className="grupo-corpo" inert={!aberta}>
        <ul className="grupo-membros" id={idMembros}>
          {grupo.membros.map((c) => (
            <LinhaConvidado key={c.id} convidado={c} />
          ))}
          <li className="grupo-acoes">
            <Link href={`/convidados/novo?familia=${grupo.familiaId}`}>
              <Icone nome="mais" tamanho={16} /> Pessoa nesta família
            </Link>
            <AdicionarNaFamilia familiaId={grupo.familiaId} familia={grupo.nome} candidatos={candidatos} />
            <Link href={`/familias/${grupo.familiaId}`}>
              <Icone nome="editar" tamanho={16} /> Editar família
            </Link>
            {idConvite && <LinkConvite convidadoId={idConvite} familia={grupo.nome} />}
          </li>
        </ul>
      </div>
    </li>
  );
}

/**
 * A lista de convidados: busca instantânea (pelo nome da pessoa ou da família), fichas de filtro
 * e a lista agrupada — cada família é uma linha que se abre; depois vêm os convidados sem família.
 */
export function PainelConvidados({
  convidados,
  familias,
  buscaInicial = "",
  presencaInicial = "",
  tipoInicial = "",
}: {
  convidados: Convidado[];
  familias: FamiliaResumida[];
  /** Busca já preenchida ao abrir (ex.: link "conferir" do relatório da migração). */
  buscaInicial?: string;
  /** Filtros já marcados ao abrir (ex.: atalhos do Início: ?presenca=confirmado, ?tipo=crianca). */
  presencaInicial?: Presenca | "";
  tipoInicial?: Tipo | "";
}) {
  const [busca, setBusca] = useState(buscaInicial);
  const [presenca, setPresenca] = useState<Presenca | "">(presencaInicial);
  const [tipo, setTipo] = useState<Tipo | "">(tipoInicial);
  const [abertas, setAbertas] = useState<Set<string>>(new Set());

  const nomesFamilias = useMemo(
    () => Object.fromEntries(familias.map((f) => [f.id, f.nome])),
    [familias],
  );
  const ladoDa = useMemo(() => new Map(familias.map((f) => [f.id, f.lado])), [familias]);
  const totalPorFamilia = useMemo(() => {
    const contagem = new Map<string, number>();
    for (const c of convidados) {
      if (c.familiaId) contagem.set(c.familiaId, (contagem.get(c.familiaId) ?? 0) + 1);
    }
    return contagem;
  }, [convidados]);

  const filtrados = filtrarConvidados(convidados, { busca, presenca, tipo }, nomesFamilias);
  /** Para a janela "Adicionar convidados": todos menos as vagas reservadas e quem já é da família. */
  const candidatosPara = (familiaId: string): Candidato[] =>
    convidados
      .filter((c) => c.familiaId !== familiaId && !ehReservado(c))
      .map((c) => ({ id: c.id, nome: c.nome, familia: nomesFamilias[c.familiaId] ?? "" }));
  const grupos = agruparPorFamilia(filtrados, familias);
  const temFiltro = Boolean(busca.trim() || presenca || tipo);
  // Com filtro ativo, as famílias encontradas já aparecem abertas.
  const estaAberta = (id: string) => (temFiltro ? !abertas.has(id) : abertas.has(id));
  const alternar = (id: string) =>
    setAbertas((atual) => {
      const nova = new Set(atual);
      if (nova.has(id)) nova.delete(id);
      else nova.add(id);
      return nova;
    });
  const mudarFiltro = <T,>(definir: (v: T) => void) => (v: T) => {
    definir(v);
    setAbertas(new Set());
  };
  const limpar = () => {
    setBusca("");
    setPresenca("");
    setTipo("");
    setAbertas(new Set());
  };

  return (
    <section className="painel-lista" aria-label="Lista de convidados">
      <div className="barra-busca">
        <label className="campo-busca">
          <Icone nome="busca" tamanho={18} />
          <input
            type="search"
            placeholder="Buscar convidado ou família"
            value={busca}
            onChange={(e) => mudarFiltro(setBusca)(e.target.value)}
            aria-label="Buscar convidado ou família"
            autoComplete="off"
          />
          {busca && (
            <button type="button" className="limpar-busca" onClick={() => setBusca("")} aria-label="Limpar busca">
              <Icone nome="fechar" tamanho={16} />
            </button>
          )}
        </label>
        <div className="filtros-fichas">
          <Fichas rotulo="Presença" opcoes={OPCOES_PRESENCA} valor={presenca} aoMudar={mudarFiltro(setPresenca)} />
          <Fichas rotulo="Idade" opcoes={OPCOES_TIPO} valor={tipo} aoMudar={mudarFiltro(setTipo)} />
        </div>
      </div>

      <p className="contagem" aria-live="polite">
        {temFiltro ? (
          <>
            {filtrados.length} de {convidados.length} convidados ·{" "}
            <button type="button" className="link" onClick={limpar}>
              limpar filtros
            </button>
          </>
        ) : (
          <>{convidados.length} convidados</>
        )}
      </p>

      {filtrados.length === 0 && (
        <p className="vazio">
          {convidados.length === 0 ? "Nenhum convidado cadastrado ainda." : "Ninguém encontrado com esses filtros."}
        </p>
      )}

      {grupos.familias.length > 0 && (
        <>
          <h2 className="titulo-grupo">
            Famílias <span>{grupos.familias.length}</span>
          </h2>
          <ul className="lista-familias">
            {grupos.familias.map((g) => (
              <LinhaFamilia
                key={g.familiaId}
                grupo={g}
                lado={ladoDa.get(g.familiaId)}
                aberta={estaAberta(g.familiaId)}
                aoAlternar={() => alternar(g.familiaId)}
                totalNaFamilia={totalPorFamilia.get(g.familiaId) ?? g.membros.length}
                idConvite={conviteDaFamilia(convidados, g.familiaId)}
                candidatos={candidatosPara(g.familiaId)}
              />
            ))}
          </ul>
        </>
      )}

      {grupos.semFamilia.length > 0 && (
        <>
          <h2 className="titulo-grupo">
            Sem família <span>{grupos.semFamilia.length}</span>
          </h2>
          <ul className="lista-convidados cartao">
            {grupos.semFamilia.map((c) => (
              <LinhaConvidado key={c.id} convidado={c} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
