"use client";

import { useEffect, useState, type ReactNode } from "react";
import { tocarMusica } from "./musica";
import { Caligrafia, Papel, SELO } from "./Ornamentos";

/** Guarda na aba do navegador que o envelope já foi aberto (recarregar não fecha de novo). */
const CHAVE_ABERTO = "convite-aberto";
/** Duração da abertura completa (selo → aba → carta → some). Acompanha o convite.css. */
const DURACAO_ABERTURA = 4100;

type Estado = "fechado" | "abrindo" | "aberto";

/**
 * Capa do site, em tela cheia (celular e computador): um envelope feito com o papel da referência
 * "Convite_Inicial", fechado pelo selo da referência "Selo". Tocar no selo: o selo se solta,
 * a aba abre, a carta sobe e, enquanto o envelope some, ela assenta no tamanho cheio, exatamente
 * sobre o cartão da página (mesmo conteúdo, mesmo lugar): a troca não aparece.
 */
export function Capa({ destinatario, carta }: { destinatario?: string; carta: ReactNode }) {
  const [estado, setEstado] = useState<Estado>("fechado");

  useEffect(() => {
    let aberto = false;
    try {
      aberto = sessionStorage.getItem(CHAVE_ABERTO) === "sim";
    } catch {
      // sem armazenamento: mostra o envelope de novo
    }
    if (aberto) {
      setEstado("aberto");
      return;
    }
    document.documentElement.classList.add("convite-travado");
    return () => document.documentElement.classList.remove("convite-travado");
  }, []);

  function abrir() {
    if (estado !== "fechado") return;
    // A música começa junto com a abertura (precisa ser dentro do toque, por causa do celular).
    tocarMusica();
    try {
      sessionStorage.setItem(CHAVE_ABERTO, "sim");
    } catch {
      // segue sem lembrar
    }
    const rapido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEstado("abrindo");
    window.setTimeout(
      () => {
        document.documentElement.classList.remove("convite-travado");
        setEstado("aberto");
      },
      rapido ? 350 : DURACAO_ABERTURA,
    );
  }

  if (estado === "aberto") return null;

  return (
    <div className="env" data-estado={estado} role="dialog" aria-label="Convite de casamento de Pedro e Sophia">
      <div className="env-palco">
        <div className="env-fundo" aria-hidden="true">
          <Papel />
        </div>
        <div className="cv-cartao env-carta" aria-hidden="true">
          {carta}
        </div>
        <div className="env-bolso" aria-hidden="true">
          <Papel />
          <svg className="env-vincos" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 80 L50 53 L100 80" />
          </svg>
        </div>
        <div className="env-aba" aria-hidden="true">
          <div className="env-aba-frente">
            <Papel />
          </div>
          <div className="env-aba-verso">
            <Papel />
          </div>
        </div>
        <button type="button" className="env-selo" onClick={abrir} aria-label="Abrir o convite">
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem pequena e fixa */}
          <img src={SELO} alt="" width={250} height={250} draggable={false} />
        </button>
        <div className="env-rodape">
          {destinatario && (
            <p className="env-para">
              <span>Para</span>
              <span>
                <Caligrafia texto={destinatario} />
              </span>
            </p>
          )}
          <p className="env-dica">Toque no selo para abrir</p>
        </div>
      </div>
      <button type="button" className="env-pular" onClick={abrir}>
        Pular
      </button>
    </div>
  );
}
