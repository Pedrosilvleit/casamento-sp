"use client";

import { useEffect, useState } from "react";
import { Flap } from "@/app/(painel)/Flap";
import { contagemRegressiva } from "@/modulos/inicio";

const dois = (n: number) => String(n).padStart(2, "0");

/**
 * Contagem regressiva em placas que viram (o mesmo Flap do painel), no visual do convite:
 * placas brancas com fio dourado. Meses, dias, horas, minutos e segundos, andando sozinha.
 * Começa com a hora do servidor (sem diferença na hidratação) e passa a andar no aparelho.
 */
export function ContagemPlacas({ agoraServidor }: { agoraServidor: number }) {
  const [agora, setAgora] = useState(agoraServidor);

  useEffect(() => {
    setAgora(Date.now());
    // Acorda no começo de cada segundo, junto com o relógio do aparelho.
    let timer = 0;
    const tique = () => {
      setAgora(Date.now());
      timer = window.setTimeout(tique, 1000 - (Date.now() % 1000));
    };
    timer = window.setTimeout(tique, 1000 - (Date.now() % 1000));
    return () => window.clearTimeout(timer);
  }, []);

  const c = contagemRegressiva(agora);
  if (c.chegou) return <p className="cv-placas-hoje">É hoje!</p>;

  const unidades = [
    { chave: "me", valor: String(c.meses), rotulo: c.meses === 1 ? "mês" : "meses", n: c.meses },
    { chave: "d", valor: String(c.dias), rotulo: c.dias === 1 ? "dia" : "dias", n: c.dias },
    { chave: "h", valor: dois(c.horas), rotulo: c.horas === 1 ? "hora" : "horas", n: c.horas },
    { chave: "mi", valor: dois(c.minutos), rotulo: c.minutos === 1 ? "minuto" : "minutos", n: c.minutos },
    { chave: "s", valor: dois(c.segundos), rotulo: c.segundos === 1 ? "segundo" : "segundos", n: c.segundos },
  ];

  return (
    <div className="cv-placas" role="timer" aria-label={`Faltam ${unidades.map((u) => `${u.n} ${u.rotulo}`).join(", ")}`}>
      {unidades.map((u) => (
        <div key={u.chave} className="cv-placa">
          <span className="cv-placa-valor" aria-hidden="true">
            <Flap valor={u.valor} />
          </span>
          <span className="cv-placa-rotulo" aria-hidden="true">
            {u.rotulo}
          </span>
        </div>
      ))}
    </div>
  );
}
