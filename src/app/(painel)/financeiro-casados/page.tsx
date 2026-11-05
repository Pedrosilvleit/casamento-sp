import { SecaoEmConstrucao } from "@/componentes/SecaoEmConstrucao";

export const metadata = { title: "Financeiro Casados · Casamento S&P" };

export default function PaginaFinanceiroCasados() {
  return (
    <SecaoEmConstrucao
      titulo="Financeiro Casados"
      descricao="Entradas e saídas do casal, com resumo por mês."
    />
  );
}
