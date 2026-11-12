"use client";

import { useEffect, useState } from "react";
import { Icone } from "@/componentes/Icone";
import { Buganvilia } from "@/componentes/Marca";
import { hojeIso } from "@/lib/formato";
import { contagemRegressiva, DATA_CASAMENTO, diasAte, HORA_CASAMENTO } from "@/modulos/inicio";
import {
  COOKIE_MODO_CONTAGEM,
  COOKIE_TAMANHO_CONTAGEM,
  type ModoContagem,
  type TamanhoContagem,
} from "@/modulos/preferencias";
import { alternarBlocoAcao } from "./acoes-inicio";
import { Flap } from "./Flap";

const dois = (n: number) => String(n).padStart(2, "0");

function guardar(nome: string, valor: string) {
  try {
    document.cookie = `${nome}=${valor}; path=/; max-age=${60 * 60 * 24 * 400}; samesite=lax`;
  } catch {
    // sem cookie: vale até recarregar
  }
}

/**
 * Contagem regressiva para o casamento. Fica sempre em primeiro no Início.
 * - "Dias": quantos dias faltam (255 dias).
 * - "Meses": meses, dias, horas, minutos e segundos, andando sozinha.
 * Modo e tamanho (grande ou compacta): cada aparelho guarda a sua escolha.
 */
export function ContagemCasamento({
  agoraServidor,
  tamanhoInicial,
  modoInicial,
}: {
  agoraServidor: number;
  tamanhoInicial: TamanhoContagem;
  modoInicial: ModoContagem;
}) {
  // Começa com a hora do servidor (igual nos dois lados, sem diferença na hidratação) e passa a andar no aparelho.
  const [agora, setAgora] = useState(agoraServidor);
  const [tamanho, setTamanho] = useState(tamanhoInicial);
  const [modo, setModo] = useState(modoInicial);
  // Só anima a troca quando a pessoa troca (não ao abrir a página).
  const [trocou, setTrocou] = useState(false);

  useEffect(() => {
    setAgora(Date.now());
    // Acorda no começo de cada segundo, para os segundos virarem juntos com o relógio do aparelho.
    let timer = 0;
    const tique = () => {
      setAgora(Date.now());
      timer = window.setTimeout(tique, 1000 - (Date.now() % 1000));
    };
    timer = window.setTimeout(tique, 1000 - (Date.now() % 1000));
    return () => window.clearTimeout(timer);
  }, []);

  const c = contagemRegressiva(agora);
  const [ano, mes, dia] = DATA_CASAMENTO.split("-");
  const hora = HORA_CASAMENTO.replace(":00", "h");

  // Dias de calendário até a data (como era antes): amanhã = 1 dia, no dia = "É hoje!".
  const dias = diasAte(DATA_CASAMENTO, hojeIso(new Date(agora)));

  const trocarTamanho = () => {
    const novo: TamanhoContagem = tamanho === "grande" ? "compacta" : "grande";
    setTamanho(novo);
    guardar(COOKIE_TAMANHO_CONTAGEM, novo);
  };

  const escolherModo = (novo: ModoContagem) => {
    if (novo === modo) return;
    setTrocou(true);
    setModo(novo);
    guardar(COOKIE_MODO_CONTAGEM, novo);
  };

  // Chavinha com uma pílula dourada que desliza até a opção escolhida.
  const seletor = (
    <div className="seletor-modo" role="group" aria-label="Contar em" data-modo={modo}>
      <span className="seletor-pilula" aria-hidden="true" />
      {(["dias", "meses"] as const).map((m) => (
        <button key={m} type="button" aria-pressed={modo === m} onClick={() => escolherModo(m)}>
          {m === "dias" ? "Dias" : "Meses"}
        </button>
      ))}
    </div>
  );
  const classeTroca = `contagem-troca${trocou ? " animar" : ""}`;

  const textoDias = dias > 0 ? null : dias === 0 ? "É hoje! 💍" : "Casados! 💍";

  const unidades = [
    { valor: c.meses, rotulo: c.meses === 1 ? "mês" : "meses", curto: "m" },
    { valor: c.dias, rotulo: c.dias === 1 ? "dia" : "dias", curto: "d" },
    { valor: c.horas, rotulo: c.horas === 1 ? "hora" : "horas", curto: "h" },
    { valor: c.minutos, rotulo: c.minutos === 1 ? "minuto" : "minutos", curto: "min" },
    { valor: c.segundos, rotulo: c.segundos === 1 ? "segundo" : "segundos", curto: "s" },
  ];

  const acoes = (
    <div className="contagem-acoes">
      <button
        type="button"
        className="botao-icone widget-fechar"
        onClick={trocarTamanho}
        aria-label={tamanho === "grande" ? "Deixar a contagem compacta" : "Deixar a contagem grande"}
        title={tamanho === "grande" ? "Compactar" : "Aumentar"}
      >
        <Icone nome={tamanho === "grande" ? "recolher" : "expandir"} tamanho={16} />
      </button>
      <form action={alternarBlocoAcao}>
        <input type="hidden" name="bloco" value="contagem" />
        <input type="hidden" name="visivel" value="nao" />
        <button type="submit" className="botao-icone widget-fechar" aria-label="Esconder a contagem" title="Esconder do início">
          <Icone nome="fechar" tamanho={16} />
        </button>
      </form>
    </div>
  );

  if (tamanho === "compacta") {
    return (
      <section className="contagem-casamento contagem-compacta contagem-hero widget widget-inteiro" aria-label="Contagem para o casamento">
        <p className="contagem-linha">
          <span key={modo} className={`${classeTroca} contagem-troca-linha`}>
          {modo === "dias" ? (
            textoDias ? (
              <strong>{textoDias}</strong>
            ) : (
              <>
                <span className="contagem-faltam">Faltam</span>
                <span className="contagem-numeros">
                  <span>
                    <strong>{dias}</strong>
                    <small>{dias === 1 ? " dia" : " dias"}</small>
                  </span>
                </span>
              </>
            )
          ) : c.chegou ? (
            <strong>É hoje! 💍</strong>
          ) : (
            <>
              <span className="contagem-faltam">Faltam</span>
              <span className="contagem-numeros" aria-hidden="true">
                {unidades.map((u, i) => (
                  <span key={u.curto}>
                    <strong>{i < 2 ? u.valor : dois(u.valor)}</strong>
                    <small>{u.curto}</small>
                  </span>
                ))}
              </span>
              <span className="sr-only">
                {unidades.map((u) => `${u.valor} ${u.rotulo}`).join(", ")}
              </span>
            </>
          )}
          </span>
          <span className="contagem-data-curta">
            {dia}·{mes}·{ano} · {hora}
          </span>
        </p>
        <div className="contagem-canto">
          {seletor}
          {acoes}
        </div>
      </section>
    );
  }

  return (
    <section className="contagem-casamento contagem-hero widget widget-inteiro" aria-label="Contagem para o casamento">
      <Buganvilia variante="par" className="contagem-flores" />
      <div className="contagem-canto-esquerdo">{seletor}</div>
      {acoes}
      <p className="sobretitulo">Sophia &amp; Pedro</p>
      <div key={modo} className={classeTroca}>
      {modo === "dias" ? (
        textoDias ? (
          <p className="contagem-numero contagem-hoje">{textoDias}</p>
        ) : (
          <>
            <p className="contagem-numero contagem-digitos">
              <span className="sr-only">{dias}</span>
              {String(dias)
                .split("")
                .map((d, i) => (
                  <span key={i} className="contagem-digito" aria-hidden="true">
                    <Flap valor={d} />
                  </span>
                ))}
              <small>{dias === 1 ? " dia" : " dias"}</small>
            </p>
            <p className="contagem-texto">para o grande dia</p>
          </>
        )
      ) : c.chegou ? (
        <p className="contagem-numero contagem-hoje">É hoje! 💍</p>
      ) : (
        <>
          <div className="contagem-relogio" role="timer" aria-label={`Faltam ${unidades.map((u) => `${u.valor} ${u.rotulo}`).join(", ")}`}>
            {unidades.map((u, i) => (
              <div key={u.curto} className="contagem-unidade">
                <span className="contagem-valor" aria-hidden="true">
                  <Flap valor={i < 2 ? String(u.valor) : dois(u.valor)} />
                </span>
                <span className="contagem-rotulo" aria-hidden="true">
                  {u.rotulo}
                </span>
              </div>
            ))}
          </div>
          <p className="contagem-texto">para o grande dia</p>
        </>
      )}
      </div>
      <p className="contagem-data">
        {dia} · {mes} · {ano} · {hora}
      </p>
    </section>
  );
}
