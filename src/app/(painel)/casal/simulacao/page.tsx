import Link from "next/link";
import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { calcularDias } from "@/modulos/casal-calculo";
import { carregarCasal, paraCalculo } from "@/modulos/casal";
import { Simulador } from "./Simulador";

export const metadata = { title: "Simulação · Casamento S&P" };

export default async function PaginaSimulacao() {
  await exigirUsuario();
  const hoje = hojeIso();
  const dados = await carregarCasal(obterPlanilha());

  if (!dados.config.dataInicial) {
    return (
      <p className="vazio">
        Para simular, primeiro informe o saldo de hoje no <Link href="/casal">Dia a dia</Link>.
      </p>
    );
  }

  // 24 meses à frente: o simulador recorta conforme o período escolhido.
  const calculo = paraCalculo(dados, hoje, 24);
  const diarioAtual = calcularDias({ ...calculo, ate: hoje < calculo.dataInicial ? calculo.dataInicial : hoje }).diario.porDia;

  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Lançamentos Casal</p>
          <h1>Simulação</h1>
          <p className="texto-suave">
            Dá para fazer? Coloque um plano (uma compra, uma viagem, um parcelamento, uma renda extra) e veja como fica o
            saldo nos próximos meses, com as cores da planilha.
          </p>
        </div>
      </header>
      <Simulador
        dados={calculo}
        diarioAtual={diarioAtual}
        reserva={dados.ajustesCiclo.reservaMinima}
        marcoId={dados.ajustesCiclo.marcoId}
        opcoesMarco={dados.fixos.filter((f) => f.tipo === "entrada").map((f) => ({ id: f.id, descricao: f.descricao, dia: f.dia }))}
      />
    </>
  );
}
