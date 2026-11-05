"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const SECOES = [
  { href: "/", rotulo: "Início" },
  { href: "/convidados", rotulo: "Convidados" },
  { href: "/familias", rotulo: "Famílias" },
  { href: "/financeiro-casamento", rotulo: "Financeiro Casamento" },
  { href: "/financeiro-casados", rotulo: "Financeiro Casados" },
  { href: "/cortejo", rotulo: "Cortejo" },
] as const;

export function Menu() {
  const caminho = usePathname();
  return (
    <nav className="menu" aria-label="Seções">
      {SECOES.map((secao) => {
        const ativa = secao.href === "/" ? caminho === "/" : caminho.startsWith(secao.href);
        return (
          <Link key={secao.href} href={secao.href} aria-current={ativa ? "page" : undefined}>
            {secao.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
