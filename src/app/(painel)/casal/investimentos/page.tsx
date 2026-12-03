import { BotaoExcluir } from "@/componentes/BotaoExcluir";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { calcularDias, projetarRendimento, resumirMeses, saldoInvestimento } from "@/modulos/casal-calculo";
import { carregarCasal, dadosDoCiclo, paraCalculo } from "@/modulos/casal";
import { excluirInvestimentoAcao, excluirMovimentoAcao } from "../acoes";
import { CartaoCiclo } from "../CartaoCiclo";
import { mesCurto } from "../componentes";
import { FormularioInvestimento, FormularioMovimento } from "../Formularios";

export const metadata = { title: "Investimentos · Casamento S&P" };

const ROTULO_FINALIDADE = { casamento: "Casamento", a_decidir: "A decidir", outros: "Outros" } as const;
const ROTULO_MOV = { aporte: "Guardou", resgate: "Resgatou", saldo: "Saldo atualizado" } as const;

export default async function PaginaInvestimentos() {
  await exigirUsuario();
  const hoje = hojeIso();
  const dados = await carregarCasal(obterPlanilha());
  const { investimentos, movimentos } = dados;
  const saldos = new Map(investimentos.map((i) => [i.id, saldoInvestimento(movimentos.filter((m) => m.investimentoId === i.id))]));
  const total = [...saldos.values()].reduce((t, v) => t + v, 0);
  const projetado12 = investimentos.reduce((t, i) => t + projetarRendimento(saldos.get(i.id) ?? 0, i.taxaMensal, 12), 0);

  const meses = dados.config.dataInicial
    ? resumirMeses(calcularDias(paraCalculo(dados, hoje, 0)).dias, movimentos).slice(-12).reverse()
    : [];
  const dadosCiclo = dadosDoCiclo(dados, hoje);
  const opcoesMarco = dados.fixos
    .filter((f) => f.tipo === "entrada")
    .map((f) => ({ id: f.id, descricao: f.descricao, dia: f.dia }));
  const guardadoTotal = meses.reduce((t, m) => t + m.guardado, 0);
  const rendaTotal = meses.reduce((t, m) => t + m.renda, 0);

  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Lançamentos Casal</p>
          <h1>Investimentos</h1>
        </div>
      </header>

      <section className="painel-hoje">
        <div className="cartao">
          <span className="rotulo">Total investido</span>
          <strong className="valor-destaque texto-pago">{formatarReais(total)}</strong>
          <small>{investimentos.length} {investimentos.length === 1 ? "investimento" : "investimentos"}</small>
        </div>
        <div className="cartao">
          <span className="rotulo">Daqui a 12 meses</span>
          <strong className="valor-destaque">{formatarReais(projetado12)}</strong>
          <small>só com o rendimento informado, sem novos aportes</small>
        </div>
      </section>

      <CartaoCiclo dados={dadosCiclo} hoje={hoje} opcoesMarco={opcoesMarco} marcoId={dados.ajustesCiclo.marcoId} />

      <details className="editar-recolhido" open={investimentos.length === 0}>
        <summary>
          <Icone nome="mais" tamanho={16} /> Novo investimento
        </summary>
        <FormularioInvestimento />
      </details>

      {investimentos.length === 0 ? (
        <p className="vazio">Nenhum investimento ainda. Cadastre a caixinha, o CDB ou o Tesouro de vocês.</p>
      ) : (
        <div className="lista-contratos">
          {investimentos.map((inv) => {
            const movs = movimentos.filter((m) => m.investimentoId === inv.id).slice().reverse();
            return (
              <article key={inv.id} className="cartao cartao-contrato">
                <div className="contrato-cabeca">
                  <div>
                    <h2>{inv.nome}</h2>
                    <span className="etiqueta">
                      {[ROTULO_FINALIDADE[inv.finalidade], inv.tipo, inv.taxaMensal > 0 ? `${String(inv.taxaMensal).replace(".", ",")}% ao mês` : ""].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <strong className="valor-investimento texto-pago">{formatarReais(saldos.get(inv.id) ?? 0)}</strong>
                </div>
                {inv.taxaMensal > 0 && (
                  <p className="texto-suave">
                    Em 12 meses: {formatarReais(projetarRendimento(saldos.get(inv.id) ?? 0, inv.taxaMensal, 12))} (sem novos aportes)
                  </p>
                )}
                <details className="editar-recolhido">
                  <summary>
                    <Icone nome="mais" tamanho={16} /> Guardar, resgatar ou atualizar saldo
                  </summary>
                  <FormularioMovimento investimentoId={inv.id} hoje={hoje} dadosCiclo={dadosCiclo} />
                </details>
                {movs.length > 0 && (
                  <ul className="movimentos">
                    {movs.slice(0, 6).map((m) => (
                      <li key={m.id}>
                        <span>
                          {ROTULO_MOV[m.tipo]} <small>{formatarData(m.data)}</small>
                        </span>
                        <span className={m.tipo === "resgate" ? "texto-falta" : m.tipo === "aporte" ? "texto-pago" : ""}>
                          {m.tipo === "resgate" ? "−" : m.tipo === "aporte" ? "+" : "="} {formatarReais(m.valor)}
                        </span>
                        <BotaoExcluir acao={excluirMovimentoAcao} id={m.id} pergunta="Excluir este registro?" rotulo="×" />
                      </li>
                    ))}
                  </ul>
                )}
                <details className="editar-recolhido">
                  <summary>
                    <Icone nome="editar" tamanho={16} /> Editar investimento
                  </summary>
                  <FormularioInvestimento investimento={inv} />
                  <div className="acoes">
                    <BotaoExcluir
                      acao={excluirInvestimentoAcao}
                      id={inv.id}
                      pergunta={`Excluir ${inv.nome} e todo o histórico dele? O saldo do dia a dia também muda (os aportes saem da conta).`}
                      rotulo="Excluir investimento"
                    />
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      )}

      {meses.length > 0 && (
        <>
          <h2 className="titulo-grupo">Quanto guardamos por mês</h2>
          <div className="cartao rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Mês</th>
                  <th className="valor">Entradas</th>
                  <th className="valor">Guardado</th>
                  <th className="valor">%</th>
                </tr>
              </thead>
              <tbody>
                {meses.map((m) => (
                  <tr key={m.mes}>
                    <td>{mesCurto(m.mes)}</td>
                    <td className="valor">{formatarReais(m.renda)}</td>
                    <td className={`valor ${m.guardado > 0 ? "texto-pago" : m.guardado < 0 ? "texto-falta" : ""}`}>{formatarReais(m.guardado)}</td>
                    <td className="valor">
                      {m.percentualGuardado === null ? "—" : `${(m.percentualGuardado * 100).toFixed(1).replace(".", ",")}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th>Total</th>
                  <th className="valor"></th>
                  <th className="valor">{formatarReais(guardadoTotal)}</th>
                  <th className="valor">{rendaTotal > 0 ? `${((guardadoTotal / rendaTotal) * 100).toFixed(1).replace(".", ",")}%` : "—"}</th>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="texto-suave">Guardado = aportes − resgates do mês. A % é sobre o que entrou de renda (sem contar resgates).</p>
        </>
      )}
    </>
  );
}
