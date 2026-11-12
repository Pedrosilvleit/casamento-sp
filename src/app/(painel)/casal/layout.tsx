import { Abas } from "@/componentes/Menu";

const ABAS = [
  { href: "/casal", rotulo: "Dia a dia", exato: true },
  { href: "/casal/agenda", rotulo: "Agenda" },
  { href: "/casal/fixos", rotulo: "Contas fixas" },
  { href: "/casal/categorias", rotulo: "Categorias e diário" },
  { href: "/casal/simulacao", rotulo: "Simulação" },
  { href: "/casal/investimentos", rotulo: "Investimentos" },
];

export default function LayoutCasal({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Abas abas={ABAS} rotulo="Lançamentos Casal" />
      {children}
    </>
  );
}
