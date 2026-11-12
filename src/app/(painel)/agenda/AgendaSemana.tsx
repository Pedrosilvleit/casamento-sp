"use client";

import Link from "next/link";
import { useState } from "react";
import { Icone } from "@/componentes/Icone";
import type { EventoAgenda } from "@/lib/agenda/tipos";
import { nomeDaPessoa } from "@/modulos/atividades";
import { corDoMarcador, diaCurto, eventosDoDia, inicioDaSemana, LINK_AGENDA, type Marcador } from "@/modulos/agenda";
import { somarDias } from "@/modulos/casal-calculo";
import { corDoEvento } from "./cores";
import { Fichas } from "@/componentes/PilulaDeslizante";

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

/** Widget do Início: os 7 dias da semana com os eventos, e a opção de ver a próxima semana. */
export function AgendaSemana({ eventos, marcadores, hoje }: { eventos: EventoAgenda[]; marcadores: Marcador[]; hoje: string }) {
  const [semana, setSemana] = useState<0 | 1>(0);
  const inicio = somarDias(inicioDaSemana(hoje), semana * 7);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(inicio, i));
  const fim = dias[6];
  const comEventos = dias.filter((d) => eventosDoDia(eventos, d).length > 0);

  return (
    <div className="agenda-semana-widget">
      <Fichas rotulo="Qual semana">
        <button type="button" className="ficha" aria-pressed={semana === 0} onClick={() => setSemana(0)}>
          Esta semana
        </button>
        <button type="button" className="ficha" aria-pressed={semana === 1} onClick={() => setSemana(1)}>
          Próxima semana
        </button>
      </Fichas>

      <div className="semana-faixa">
        {dias.map((d, i) => {
          const doDia = eventosDoDia(eventos, d);
          const cores = [...new Set(doDia.map((e) => corDoEvento(e, marcadores)))];
          return (
            <Link
              key={d}
              href={`${LINK_AGENDA}?mes=${d.slice(0, 7)}&dia=${d}`}
              className={`semana-dia${d === hoje ? " hoje" : ""}${d < hoje ? " passado" : ""}`}
              aria-label={`${diaCurto(d)}${doDia.length ? `, ${doDia.length} evento${doDia.length > 1 ? "s" : ""}` : ", livre"}`}
            >
              <span className="semana-nome">{DIAS[i]}</span>
              <span className="semana-numero">{Number(d.slice(8))}</span>
              <span className="agenda-pontos" aria-hidden="true">
                {cores.slice(0, 3).map((cor) => (
                  <i key={cor} className="ponto" style={{ background: cor }} />
                ))}
              </span>
            </Link>
          );
        })}
      </div>

      {comEventos.length === 0 ? (
        <p className="texto-suave">
          Nada marcado de {diaCurto(inicio)} a {diaCurto(fim)}. Semana livre!
        </p>
      ) : (
        <ul className="semana-lista">
          {comEventos.map((d) => (
            <li key={d}>
              <span className={`semana-lista-dia${d === hoje ? " hoje" : ""}`}>{d === hoje ? "Hoje" : diaCurto(d)}</span>
              <ul>
                {eventosDoDia(eventos, d).map((e) => {
                  const marcador = marcadores.find((m) => m.id === e.marcador);
                  return (
                    <li key={e.id}>
                      <Link href={`${LINK_AGENDA}?mes=${d.slice(0, 7)}&dia=${d}`} className="semana-evento" style={{ borderLeftColor: corDoEvento(e, marcadores) }}>
                        <span className="semana-hora">{e.inicio || (e.dataFim > e.data ? "vários dias" : "dia todo")}</span>
                        <span className="semana-titulo">
                          <strong>{e.titulo}</strong>
                          {marcador && (
                            <span className="etiqueta-marcador" style={{ "--cor-marcador": corDoMarcador(marcador.cor)!.hex } as React.CSSProperties}>
                              {marcador.nome}
                            </span>
                          )}
                        </span>
                        {e.tipo === "medicacao" ? (
                          <Icone nome="remedio" tamanho={15} className="semana-quem" />
                        ) : (
                          e.autor && (
                            <span className="semana-quem" title={`Marcado por ${nomeDaPessoa(e.autor)}`}>
                              {nomeDaPessoa(e.autor).charAt(0)}
                            </span>
                          )
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
