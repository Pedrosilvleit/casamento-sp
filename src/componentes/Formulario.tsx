"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { EstadoAcao } from "@/lib/acao";
import { Icone } from "./Icone";

/**
 * Formulário ligado a uma ação do servidor. Mostra a mensagem de erro devolvida
 * pela ação e desabilita o botão enquanto salva. Se a ação pedir confirmação
 * (`estado.confirmar`), abre uma janela com "Sim" e "Não": o "Sim" reenvia os
 * mesmos dados com `confirmar_extra = sim`; o "Não" cancela sem gravar nada.
 *
 * O envio é feito à mão (e não por `<form action>`) para o React não limpar os
 * campos quando a ação volta com erro ou com a pergunta.
 */
export function Formulario({
  acao,
  rotuloBotao = "Salvar",
  children,
  className = "formulario",
}: {
  acao: (estado: EstadoAcao | null, dados: FormData) => Promise<EstadoAcao | null>;
  rotuloBotao?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [estado, executar, salvando] = useActionState(acao, null);
  const formulario = useRef<HTMLFormElement>(null);
  const [dispensado, setDispensado] = useState<EstadoAcao | null>(null);
  const pergunta = estado?.confirmar && estado !== dispensado ? estado.confirmar : null;

  const enviar = (dados: FormData) => startTransition(() => executar(dados));

  const responder = (sim: boolean) => {
    setDispensado(estado);
    if (sim && formulario.current) {
      const dados = new FormData(formulario.current);
      dados.set("confirmar_extra", "sim");
      enviar(dados);
    }
  };

  return (
    <form
      ref={formulario}
      className={className}
      onSubmit={(evento) => {
        evento.preventDefault();
        enviar(new FormData(evento.currentTarget));
      }}
    >
      {children}
      {estado?.erro && (
        <p className="erro" role="alert">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={salvando}>
        {salvando ? "Salvando…" : rotuloBotao}
      </button>
      {pergunta && <Confirmacao titulo={estado?.tituloConfirmar ?? "Vagas extras"} mensagem={pergunta} aoResponder={responder} />}
    </form>
  );
}

function Confirmacao({
  titulo,
  mensagem,
  aoResponder,
}: {
  titulo: string;
  mensagem: string;
  aoResponder: (sim: boolean) => void;
}) {
  const botaoNao = useRef<HTMLButtonElement>(null);
  useEffect(() => botaoNao.current?.focus(), []);
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => e.key === "Escape" && aoResponder(false);
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aoResponder]);

  return (
    <div className="fundo-janela" onClick={(e) => e.target === e.currentTarget && aoResponder(false)}>
      <div
        className="janela"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="janela-titulo"
        aria-describedby="janela-texto"
      >
        <span className="janela-icone" aria-hidden="true">
          <Icone nome="alerta" tamanho={26} />
        </span>
        <h2 id="janela-titulo">{titulo}</h2>
        <p id="janela-texto">{mensagem}</p>
        <div className="janela-acoes">
          <button type="button" className="secundario" ref={botaoNao} onClick={() => aoResponder(false)}>
            Não
          </button>
          <button type="button" onClick={() => aoResponder(true)}>
            Sim
          </button>
        </div>
      </div>
    </div>
  );
}
