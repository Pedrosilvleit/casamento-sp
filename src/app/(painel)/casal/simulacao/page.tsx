import Link from "next/link";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { calcularDias } from "@/modulos/casal-calculo";
import { carregarCasal, paraCalculo } from "@/modulos/casal";
import { resumirFinanceiro } from "@/modulos/financeiro-casamento";
import { Simulador, type ItemTela } from "./Simulador";

export const metadata = { title: "Simulação · Casamento S&P" };

export default async function PaginaSimulacao() {
  await exigirUsuario();
  const hoje = hojeIso();
  const [dados, { resumos }] = await Promise.all([carregarCasal(obterPlanilha()), resumirFinanceiro(obterPlanilha(), hoje)]);

  // Parcelas que faltam dos contratos do casamento em aberto (saldo ÷ meses até o prazo, a partir de hoje).
  const compromissosCasamento: ItemTela[] = resumos
    .filter((r) => r.contrato.situacao === "em_aberto" && !r.quitado && r.saldo > 0)
    .map((r) => {
      const umaVez = r.prazoVencido || r.meses <= 1;
      return {
        descricao: `Casamento: ${r.contrato.nome}`,
        tipo: "saida",
        valor: r.saldo,
        inicio: hoje,
        forma: umaVez ? "unico" : "parcelado",
        vezes: umaVez ? 1 : r.meses,
        origem: "casamento",
        resumo: umaVez
          ? `${formatarReais(r.saldo)} em ${formatarData(hoje)}`
          : `${r.meses}x de cerca de ${formatarReais(r.valorMensal)} até ${formatarData(r.contrato.prazo)}`,
      };
    });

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
        compromissosCasamento={compromissosCasamento}
      />
    </>
  );
}
