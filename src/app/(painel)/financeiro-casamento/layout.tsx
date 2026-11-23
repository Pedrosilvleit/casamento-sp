import { Abas } from "@/componentes/Menu";

const ABAS_FINANCEIRO = [
  { href: "/financeiro-casamento", rotulo: "Contratos", exato: true },
  { href: "/financeiro-casamento/orcamento", rotulo: "Orçamento" },
  { href: "/financeiro-casamento/projecoes", rotulo: "Projeções" },
  { href: "/financeiro-casamento/simulacao", rotulo: "Simulação" },
];

export default function LayoutFinanceiroCasamento({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Abas abas={ABAS_FINANCEIRO} rotulo="Financeiro do Casamento" />
      {children}
    </>
  );
}
