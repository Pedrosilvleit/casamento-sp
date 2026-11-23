"use client";

import { useEffect, useState } from "react";

/** "Faltam 246 dias": discreto, abaixo da data. Vazio no servidor para não divergir do aparelho. */
export function Contagem({ momento }: { momento: string }) {
  const [dias, setDias] = useState<number | null>(null);

  useEffect(() => {
    const calcular = () => setDias(Math.max(0, Math.floor((new Date(momento).getTime() - Date.now()) / 86_400_000)));
    calcular();
    const t = window.setInterval(calcular, 60_000);
    return () => window.clearInterval(t);
  }, [momento]);

  if (dias === null) return <p className="cv-contagem">&nbsp;</p>;
  if (dias === 0) return <p className="cv-contagem">É hoje!</p>;
  return <p className="cv-contagem">{dias === 1 ? "Falta 1 dia" : `Faltam ${dias} dias`}</p>;
}
