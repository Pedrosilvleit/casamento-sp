"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Icone } from "@/componentes/Icone";
import { normalizarTexto } from "@/lib/formato";
import { adicionarNaFamiliaAcao } from "./acoes";

/** Quem pode entrar na família: sem família primeiro; quem está em outra família mostra qual. */
export interface Candidato {
  id: string;
  nome: string;
  /** Nome da família atual, ou vazio. */
  familia: string;
}

type Etapa = "escolher" | "confirmar";

/**
 * Botão "Adicionar convidados" da família: abre uma janela para marcar várias pessoas da lista,
 * pede a confirmação com os nomes e só então salva. "Não" cancela tudo.
 */
export function AdicionarNaFamilia({
  familiaId,
  familia,
  candidatos,
  className = "acao-link",
}: {
  familiaId: string;
  familia: string;
  candidatos: Candidato[];
  className?: string;
}) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setAberta(true)}>
        <Icone nome="convidados" tamanho={16} /> Adicionar convidados
      </button>
      {aberta && (
        <Janela familiaId={familiaId} familia={familia} candidatos={candidatos} aoFechar={() => setAberta(false)} />
      )}
    </>
  );
}

function Janela({
  familiaId,
  familia,
  candidatos,
  aoFechar,
}: {
  familiaId: string;
  familia: string;
  candidatos: Candidato[];
  aoFechar: () => void;
}) {
  const [etapa, setEtapa] = useState<Etapa>("escolher");
  const [busca, setBusca] = useState("");
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  const router = useRouter();
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => campo.current?.focus(), []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && !pendente && aoFechar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aoFechar, pendente]);

  const visiveis = useMemo(() => {
    const termo = normalizarTexto(busca);
    const lista = termo
      ? candidatos.filter((c) => normalizarTexto(`${c.nome} ${c.familia}`).includes(termo))
      : candidatos;
    // sem família primeiro, depois quem já tem família; cada parte em ordem de nome
    return [...lista].sort(
      (a, b) => Number(Boolean(a.familia)) - Number(Boolean(b.familia)) || a.nome.localeCompare(b.nome, "pt-BR"),
    );
  }, [busca, candidatos]);

  const escolhidos = candidatos.filter((c) => marcados.has(c.id));

  function alternar(id: string) {
    setMarcados((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  function salvar() {
    setErro("");
    iniciar(async () => {
      const r = await adicionarNaFamiliaAcao(familiaId, [...marcados]);
      if ("erro" in r) {
        setErro(r.erro);
        setEtapa("escolher");
        return;
      }
      router.refresh();
      aoFechar();
    });
  }

  // No <body>: dentro da página, a animação de entrada prenderia a janela ao cartão.
  return createPortal(
    <div className="fundo-janela" onClick={(e) => e.target === e.currentTarget && !pendente && aoFechar()}>
      {etapa === "escolher" ? (
        <div className="janela janela-familia" role="dialog" aria-modal="true" aria-labelledby="adicionar-titulo">
          <h2 id="adicionar-titulo">Adicionar à {familia}</h2>
          <p>Marque quem faz parte desta família. Dá para escolher várias pessoas.</p>
          <label className="campo-busca janela-busca">
            <Icone nome="busca" tamanho={18} />
            <input
              ref={campo}
              type="search"
              placeholder="Buscar pelo nome"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar convidado"
              autoComplete="off"
            />
          </label>
          <ul className="janela-escolhas">
            {visiveis.map((c) => (
              <li key={c.id}>
                <label>
                  <input type="checkbox" checked={marcados.has(c.id)} onChange={() => alternar(c.id)} />
                  <span>
                    <strong>{c.nome}</strong>
                    {c.familia && <small>Hoje na {c.familia}</small>}
                  </span>
                </label>
              </li>
            ))}
            {visiveis.length === 0 && <li className="janela-vazio">Ninguém com esse nome.</li>}
          </ul>
          {erro && <p className="janela-erro">{erro}</p>}
          <p className="janela-contagem" aria-live="polite">
            {marcados.size === 0
              ? "Ninguém selecionado"
              : `${marcados.size} ${marcados.size === 1 ? "pessoa selecionada" : "pessoas selecionadas"}`}
          </p>
          <div className="janela-acoes">
            <button type="button" className="secundario" onClick={aoFechar}>
              Cancelar
            </button>
            <button type="button" disabled={marcados.size === 0} onClick={() => setEtapa("confirmar")}>
              Adicionar
            </button>
          </div>
        </div>
      ) : (
        <div className="janela janela-familia" role="alertdialog" aria-modal="true" aria-labelledby="confirmar-titulo">
          <span className="janela-icone" aria-hidden="true">
            <Icone nome="familias" tamanho={26} />
          </span>
          <h2 id="confirmar-titulo">Tem certeza?</h2>
          <p>
            Adicionar {escolhidos.length === 1 ? "esta pessoa" : `estas ${escolhidos.length} pessoas`} à{" "}
            <strong>{familia}</strong>?
          </p>
          <ul className="janela-nomes">
            {escolhidos.map((c) => (
              <li key={c.id}>
                {c.nome}
                {c.familia && <small> (sai da {c.familia})</small>}
              </li>
            ))}
          </ul>
          <div className="janela-acoes">
            <button type="button" className="secundario" disabled={pendente} onClick={aoFechar}>
              Não, cancelar
            </button>
            <button type="button" disabled={pendente} onClick={salvar}>
              {pendente ? "Salvando…" : "Sim, adicionar"}
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
