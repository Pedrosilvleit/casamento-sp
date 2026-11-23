"use client";

import { useState } from "react";
import { Fichas } from "@/componentes/PilulaDeslizante";
import type { ResumoContrato } from "@/modulos/financeiro-casamento";
import { CartaoContrato } from "./CartaoContrato";

type Filtro = "todos" | "em_aberto" | "planejados" | "quitados";

const FILTROS: { valor: Filtro; rotulo: string; vazio: string }[] = [
  { valor: "todos", rotulo: "Todos", vazio: "" },
  { valor: "em_aberto", rotulo: "Em aberto", vazio: "Nenhum contrato em aberto." },
  { valor: "planejados", rotulo: "Planejados", vazio: "Nenhum item planejado. Cadastre como “Planejado” o que ainda não tem contrato." },
  { valor: "quitados", rotulo: "Quitados", vazio: "Nenhum contrato quitado ainda." },
];

function passa(r: ResumoContrato, filtro: Filtro): boolean {
  const planejado = r.contrato.situacao === "planejado";
  if (filtro === "planejados") return planejado;
  if (filtro === "quitados") return r.quitado;
  if (filtro === "em_aberto") return !planejado && !r.quitado;
  return true;
}

/** Lista dos contratos com o filtro rápido no topo. */
export function ListaContratos({ resumos }: { resumos: ResumoContrato[] }) {
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const visiveis = resumos.filter((r) => passa(r, filtro));
  return (
    <>
      {/* faixa que rola para o lado no celular, sem empurrar a página */}
      <div className="filtros-fichas">
        <Fichas rotulo="Filtrar contratos">
          {FILTROS.map((f) => (
            <button key={f.valor} type="button" className="ficha" aria-pressed={filtro === f.valor} onClick={() => setFiltro(f.valor)}>
              {f.rotulo} <span className="ficha-numero">{resumos.filter((r) => passa(r, f.valor)).length}</span>
            </button>
          ))}
        </Fichas>
      </div>
      {visiveis.length === 0 ? (
        <p className="vazio">{FILTROS.find((f) => f.valor === filtro)!.vazio}</p>
      ) : (
        <div className="lista-contratos" key={filtro}>
          {visiveis.map((resumo) => (
            <CartaoContrato key={resumo.contrato.id} resumo={resumo} />
          ))}
        </div>
      )}
    </>
  );
}
