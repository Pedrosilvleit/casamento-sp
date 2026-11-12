import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { lerConfigCasal } from "@/modulos/casal";
import { FormularioConfig } from "../Formularios";

export const metadata = { title: "Saldo inicial · Casamento S&P" };

export default async function PaginaSaldoInicial() {
  await exigirUsuario();
  const config = await lerConfigCasal(obterPlanilha());
  return (
    <>
      <Link href="/casal" className="voltar">
        <Icone nome="voltar" tamanho={18} /> Dia a dia
      </Link>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Lançamentos Casal</p>
          <h1>Saldo inicial</h1>
          <p className="texto-suave">
            O saldo do casal no começo de um dia. Tudo é calculado a partir daí: lançamentos antes dessa data não
            entram na conta.
          </p>
        </div>
      </header>
      <section className="cartao">
        <FormularioConfig hoje={hojeIso()} saldo={config.dataInicial ? config.saldoInicial : undefined} data={config.dataInicial} />
      </section>
    </>
  );
}
