import { redirect } from "next/navigation";

/** O antigo "Financeiro Casados" virou "Lançamentos Casal" (ticket 18). Mantido só para links antigos. */
export default function PaginaFinanceiroCasadosAntiga() {
  redirect("/casal");
}
