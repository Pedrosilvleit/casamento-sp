"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icone, type NomeIcone } from "./Icone";
import { usePilulaDeslizante } from "./PilulaDeslizante";

interface Secao {
  href: string;
  /** Nome curto (barra de baixo do celular). */
  rotulo: string;
  /** Nome completo (barra lateral do computador). Padrão: o curto. */
  rotuloLongo?: string;
  icone: NomeIcone;
  /** Outros caminhos que também acendem esta seção. */
  inclui?: string[];
}

/** As seções principais: as mesmas na barra lateral (computador) e na barra de baixo (celular). */
export const SECOES: Secao[] = [
  { href: "/", rotulo: "Início", icone: "inicio" },
  { href: "/convidados", rotulo: "Convidados", icone: "convidados" },
  { href: "/familias", rotulo: "Famílias", icone: "familias" },
  { href: "/financeiro-casamento", rotulo: "Financeiro", icone: "financeiro" },
  { href: "/casal", rotulo: "Casal", rotuloLongo: "Lançamentos Casal", icone: "casal" },
  { href: "/agenda", rotulo: "Agenda", rotuloLongo: "Agenda do casal", icone: "agenda" },
  { href: "/cortejo", rotulo: "Cortejo", icone: "cortejo" },
];

function estaAtiva(secao: Secao, caminho: string): boolean {
  if (secao.href === "/") return caminho === "/";
  return [secao.href, ...(secao.inclui ?? [])].some((h) => caminho.startsWith(h));
}

/**
 * Menu de navegação. `variante="lateral"` no computador, `"inferior"` no celular.
 * A seção ativa ganha a pílula em degradê, que desliza até a seção tocada (já no toque, sem esperar a página).
 */
export function Menu({ variante }: { variante: "lateral" | "inferior" }) {
  const caminho = usePathname();
  const ref = usePilulaDeslizante<HTMLElement>();
  const [indo, setIndo] = useState<{ de: string; para: string } | null>(null);
  const destino = indo && indo.de === caminho ? indo.para : null;
  return (
    <nav ref={ref} className={`menu menu-${variante}`} aria-label="Seções">
      <span className="pilula-deslizante" aria-hidden="true" />
      {SECOES.map((secao) => {
        const ativa = destino ? destino === secao.href : estaAtiva(secao, caminho);
        return (
          <Link
            key={secao.href}
            href={secao.href}
            aria-current={ativa ? "page" : undefined}
            aria-label={variante === "inferior" ? secao.rotulo : undefined}
            onClick={() => setIndo({ de: caminho, para: secao.href })}
          >
            <Icone nome={secao.icone} tamanho={21} />
            <span>{variante === "lateral" ? (secao.rotuloLongo ?? secao.rotulo) : secao.rotulo}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Abas de navegação dentro de uma seção (ex.: Lançamentos Casal), com a pílula dourada deslizante. */
export function Abas({ abas, rotulo }: { abas: { href: string; rotulo: string; exato?: boolean }[]; rotulo: string }) {
  const caminho = usePathname();
  const ref = usePilulaDeslizante<HTMLElement>();
  // A pílula já desliza ao tocar, sem esperar a página nova chegar.
  const [indo, setIndo] = useState<{ de: string; para: string } | null>(null);
  const destino = indo && indo.de === caminho ? indo.para : null;

  // Abas que rolam de lado: a ativa fica sempre à vista.
  useEffect(() => {
    const nav = ref.current;
    const ativa = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && ativa) nav.scrollTo({ left: ativa.offsetLeft - (nav.clientWidth - ativa.offsetWidth) / 2, behavior: "smooth" });
  }, [caminho, ref]);

  return (
    <nav ref={ref} className="abas abas-rolagem" aria-label={rotulo}>
      <span className="pilula-deslizante" aria-hidden="true" />
      {abas.map((aba) => {
        const ativa = destino ? destino === aba.href : aba.exato ? caminho === aba.href : caminho.startsWith(aba.href);
        return (
          <Link
            key={aba.href}
            href={aba.href}
            aria-current={ativa ? "page" : undefined}
            onClick={() => setIndo({ de: caminho, para: aba.href })}
          >
            {aba.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
