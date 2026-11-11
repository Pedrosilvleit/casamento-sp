"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icone, type NomeIcone } from "./Icone";

interface Secao {
  href: string;
  rotulo: string;
  icone: NomeIcone;
  /** Outros caminhos que também acendem esta seção. */
  inclui?: string[];
}

/** As seções principais: as mesmas na barra lateral (computador) e na barra de baixo (celular). */
export const SECOES: Secao[] = [
  { href: "/", rotulo: "Início", icone: "inicio" },
  { href: "/convidados", rotulo: "Convidados", icone: "convidados" },
  { href: "/familias", rotulo: "Famílias", icone: "familias" },
  {
    href: "/financeiro-casamento",
    rotulo: "Financeiro",
    icone: "financeiro",
    inclui: ["/financeiro-casados"],
  },
  { href: "/cortejo", rotulo: "Cortejo", icone: "cortejo" },
];

function estaAtiva(secao: Secao, caminho: string): boolean {
  if (secao.href === "/") return caminho === "/";
  return [secao.href, ...(secao.inclui ?? [])].some((h) => caminho.startsWith(h));
}

/** Menu de navegação. `variante="lateral"` no computador, `"inferior"` no celular. */
export function Menu({ variante }: { variante: "lateral" | "inferior" }) {
  const caminho = usePathname();
  return (
    <nav className={`menu menu-${variante}`} aria-label="Seções">
      {SECOES.map((secao) => (
        <Link
          key={secao.href}
          href={secao.href}
          aria-current={estaAtiva(secao, caminho) ? "page" : undefined}
        >
          <Icone nome={secao.icone} tamanho={variante === "inferior" ? 22 : 20} />
          <span>{secao.rotulo}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Abas para alternar entre os dois financeiros (aparecem no topo das duas telas). */
export function AbasFinanceiro() {
  const caminho = usePathname();
  const abas = [
    { href: "/financeiro-casamento", rotulo: "Casamento" },
    { href: "/financeiro-casados", rotulo: "Casados" },
  ];
  return (
    <nav className="abas" aria-label="Financeiro">
      {abas.map((aba) => (
        <Link
          key={aba.href}
          href={aba.href}
          aria-current={caminho.startsWith(aba.href) ? "page" : undefined}
        >
          {aba.rotulo}
        </Link>
      ))}
    </nav>
  );
}
