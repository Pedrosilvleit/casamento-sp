import { SecaoEmConstrucao } from "@/componentes/SecaoEmConstrucao";

export const metadata = { title: "Financeiro Casamento · Casamento S&P" };

export default function PaginaFinanceiroCasamento() {
  return (
    <SecaoEmConstrucao
      titulo="Financeiro Casamento"
      descricao="Contratos, pagamentos, saldo e valor mensal necessário até o prazo."
    />
  );
}
