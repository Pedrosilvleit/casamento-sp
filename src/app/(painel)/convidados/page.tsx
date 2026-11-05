import { SecaoEmConstrucao } from "@/componentes/SecaoEmConstrucao";

export const metadata = { title: "Convidados · Casamento S&P" };

export default function PaginaConvidados() {
  return (
    <SecaoEmConstrucao
      titulo="Convidados"
      descricao="Lista de convidados, confirmações de presença e vagas dos 200 contratados."
    />
  );
}
