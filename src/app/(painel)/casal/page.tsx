import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { calcularDias, resumirMeses, somarMeses } from "@/modulos/casal-calculo";
import { carregarCasal, paraCalculo } from "@/modulos/casal";
import { confirmarFixoAcao } from "./acoes";
import { LegendaFaixas, nomeDoMes, Saldo } from "./componentes";
import { FormularioConfig } from "./Formularios";

export const metadata = { title: "Lançamentos Casal · Casamento S&P" };

const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const diaDaSemana = (data: string) => SEMANA[new Date(`${data}T12:00:00Z`).getUTCDay()];

function mesesEntre(de: string, ate: string): number {
  const [a1, m1] = de.split("-").map(Number);
  const [a2, m2] = ate.split("-").map(Number);
  return (a2 - a1) * 12 + (m2 - m1);
}

export default async function PaginaCasal({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  await exigirUsuario();
  const hoje = hojeIso();
  const mesHoje = hoje.slice(0, 7);
  const { mes: mesParam } = await searchParams;
  const dados = await carregarCasal(obterPlanilha());

  if (!dados.config.dataInicial) {
    return (
      <>
        <header className="titulo-pagina">
          <div>
            <p className="sobretitulo">Lançamentos Casal</p>
            <h1>Vamos começar</h1>
          </div>
        </header>
        <section className="cartao comecar">
          <p>
            Informe quanto o casal tem <strong>hoje</strong> (conta + dinheiro). A partir daí o app calcula o saldo
            de cada dia, o diário e a projeção dos próximos meses, como na sua planilha.
          </p>
          <FormularioConfig hoje={hoje} />
          <p className="texto-suave">
            Também vamos criar categorias sugeridas (Comida, Gasolina, Passeio, Salário…). Depois é só ajustar em
            “Categorias e diário”.
          </p>
        </section>
      </>
    );
  }

  const inicioMes = dados.config.dataInicial.slice(0, 7);
  const mes = mesParam && /^\d{4}-\d{2}$/.test(mesParam) && mesParam >= inicioMes ? mesParam : mesHoje;
  const calc = calcularDias(paraCalculo(dados, hoje, Math.max(0, mesesEntre(mesHoje, mes))));
  const hojeDia = calc.dias.find((d) => d.data === hoje);
  const fimDoMesAtual = calc.dias.filter((d) => d.data.startsWith(mesHoje)).at(-1);
  const doMes = calc.dias.filter((d) => d.data.startsWith(mes));
  const resumo = resumirMeses(doMes, dados.movimentos)[0];
  const nomesCategorias = new Map(dados.categorias.map((c) => [c.id, c.nome]));
  const lancamentoPorId = new Map(dados.lancamentos.map((l) => [l.id, l]));
  const anterior = somarMeses(mes, -1);
  const proximo = somarMeses(mes, 1);

  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Lançamentos Casal</p>
          <h1>Dia a dia</h1>
        </div>
        <Link href="/casal/lancar" className="botao">
          <Icone nome="mais" tamanho={18} /> Lançar
        </Link>
      </header>

      <section className="painel-hoje">
        <div className="cartao hoje-saldo">
          <span className="rotulo">Saldo hoje</span>
          {hojeDia ? <Saldo valor={hojeDia.saldo} faixa={hojeDia.faixa} grande /> : <span>—</span>}
          <small>{formatarData(hoje)}</small>
        </div>
        <div className="cartao hoje-diario">
          <span className="rotulo">Pode gastar hoje</span>
          <strong className={calc.diario.restaHoje > 0 ? "texto-pago" : "texto-falta"}>
            {formatarReais(calc.diario.restaHoje)}
          </strong>
          <small>
            {formatarReais(calc.diario.disponivelPorDia)}/dia nos próximos {calc.diario.diasRestantes} dias · planejado{" "}
            {formatarReais(calc.diario.porDia)}
          </small>
        </div>
        <div className="cartao hoje-fim">
          <span className="rotulo">Fim de {nomeDoMes(mesHoje, false)}</span>
          {fimDoMesAtual && <Saldo valor={fimDoMesAtual.saldo} faixa={fimDoMesAtual.faixa} grande />}
          <small>projeção</small>
        </div>
      </section>

      {calc.pendentes.length > 0 && (
        <section className="cartao pendentes">
          <h2>Contas fixas para confirmar</h2>
          <p className="texto-suave">Já passou o dia delas. Confirme se entrou/saiu (ou lance com outro valor).</p>
          <ul>
            {calc.pendentes.map((p) => (
              <li key={`${p.fixoId}-${p.data}`}>
                <span>
                  <strong>{p.descricao}</strong>
                  <small>
                    {formatarData(p.data)} ·{" "}
                    <span className={p.tipo === "entrada" ? "texto-pago" : "texto-falta"}>
                      {p.tipo === "entrada" ? "+" : "−"} {formatarReais(p.valor)}
                    </span>
                  </small>
                </span>
                <form action={confirmarFixoAcao}>
                  <input type="hidden" name="fixo_id" value={p.fixoId} />
                  <input type="hidden" name="data" value={p.data} />
                  <input type="hidden" name="valor" value={p.valor.toFixed(2).replace(".", ",")} />
                  <button type="submit" className="botao-pequeno">Confirmar</button>
                </form>
                <Link
                  href={`/casal/lancar?fixo=${p.fixoId}&data=${p.data}`}
                  className="link-discreto"
                >
                  outro valor
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav className="navegacao-mes" aria-label="Mês">
        {anterior >= inicioMes ? (
          <Link href={`/casal?mes=${anterior}`} className="botao-icone" aria-label="Mês anterior">
            <Icone nome="voltar" />
          </Link>
        ) : (
          <span className="botao-icone desativado" />
        )}
        <h2>{nomeDoMes(mes).replace(/^./, (l) => l.toUpperCase())}</h2>
        <Link href={`/casal?mes=${proximo}`} className="botao-icone" aria-label="Próximo mês">
          <Icone nome="seta" />
        </Link>
      </nav>

      {resumo && (
        <section className="cartao resumo-mes-casal">
          <div>
            <span className="rotulo">Entradas</span>
            <strong className="texto-pago">{formatarReais(resumo.entradas)}</strong>
          </div>
          <div>
            <span className="rotulo">Saídas</span>
            <strong>{formatarReais(resumo.saidas)}</strong>
          </div>
          <div>
            <span className="rotulo">Diário</span>
            <strong>{formatarReais(resumo.diario)}</strong>
          </div>
          <div>
            <span className="rotulo">Saída total</span>
            <strong className="texto-falta">{formatarReais(resumo.saidaTotal)}</strong>
          </div>
          <div className="resumo-performance">
            <span className="rotulo">Performance</span>
            <strong className={resumo.performance >= 0 ? "texto-pago" : "texto-falta"}>
              {resumo.performance >= 0 ? "+" : ""}
              {formatarReais(resumo.performance)}
            </strong>
          </div>
          <div className="resumo-performance">
            <span className="rotulo">Saldo no fim</span>
            <Saldo valor={resumo.saldoFinal} faixa={resumo.faixa} />
          </div>
        </section>
      )}

      <div className="dias-casal" role="table" aria-label={`Dias de ${nomeDoMes(mes)}`}>
        <div className="dia-linha dia-cabeca" role="row">
          <span role="columnheader">Dia</span>
          <span role="columnheader">Entrou / saiu</span>
          <span role="columnheader">Diário</span>
          <span role="columnheader">Saldo</span>
        </div>
        {doMes.map((d) => {
          const futuro = d.data > hoje;
          return (
            <details key={d.data} className={`dia${d.data === hoje ? " dia-hoje" : ""}${futuro ? " dia-futuro" : ""}`} id={d.data === hoje ? "hoje" : undefined}>
              <summary className="dia-linha" role="row">
                <span className="dia-num">
                  <strong>{Number(d.data.slice(8))}</strong>
                  <small>{d.data === hoje ? "hoje" : diaDaSemana(d.data)}</small>
                </span>
                <span className="dia-mov">
                  {d.entradas > 0 && <span className="texto-pago">+{formatarReais(d.entradas)}</span>}
                  {d.saidas > 0 && <span className="texto-falta">−{formatarReais(d.saidas)}</span>}
                </span>
                <span className={`dia-diario ${d.tipoDiario === "real" ? "diario-real" : "diario-planejado"}`}>
                  {d.diario > 0 ? formatarReais(d.diario) : d.tipoDiario === "real" ? "R$ 0" : ""}
                </span>
                <Saldo valor={d.saldo} faixa={d.faixa} />
              </summary>
              <div className="dia-detalhe">
                {d.itens.length === 0 ? (
                  <p className="texto-suave">Nada lançado neste dia.</p>
                ) : (
                  <ul>
                    {d.itens.map((item, i) => {
                      const l = item.lancamentoId ? lancamentoPorId.get(item.lancamentoId) : undefined;
                      const conteudo = (
                        <>
                          <span>
                            {item.descricao}
                            {l && nomesCategorias.get(l.categoriaId) && l.descricao !== nomesCategorias.get(l.categoriaId) && (
                              <small> · {nomesCategorias.get(l.categoriaId)}</small>
                            )}
                            {item.previsto && <small className="etiqueta">previsto</small>}
                          </span>
                          <span className={item.tipo === "entrada" ? "texto-pago" : "texto-falta"}>
                            {item.tipo === "entrada" ? "+" : "−"} {formatarReais(item.valor)}
                          </span>
                        </>
                      );
                      return (
                        <li key={i}>
                          {l ? (
                            <Link href={`/casal/lancamentos/${l.id}`} className="item-dia">
                              {conteudo}
                            </Link>
                          ) : (
                            <span className="item-dia">{conteudo}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                <p className="dia-explica texto-suave">
                  {d.tipoDiario === "real"
                    ? `Diário: ${formatarReais(d.diario)} gastos de verdade no dia a dia.`
                    : `Diário previsto: ${formatarReais(d.diario)}.`}
                </p>
                <Link href={`/casal/lancar?data=${d.data}`} className="link-discreto">
                  <Icone nome="mais" tamanho={14} /> Lançar neste dia
                </Link>
              </div>
            </details>
          );
        })}
      </div>

      <LegendaFaixas />
      <p className="texto-suave rodape-casal">
        Saldo inicial: {formatarReais(dados.config.saldoInicial)} em {formatarData(dados.config.dataInicial)} ·{" "}
        <Link href="/casal/saldo-inicial">ajustar</Link>
      </p>
    </>
  );
}
