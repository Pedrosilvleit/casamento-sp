import { cookies } from "next/headers";
import Link from "next/link";
import type { ReactNode } from "react";
import { BarraSegmentada, BarrasRanking, Colunas, LinhaSaldo, Medidor, TabelaDados } from "@/componentes/Graficos";
import { formatar } from "@/lib/formato-grafico";
import { Icone } from "@/componentes/Icone";
import { formatarReais, hojeIso } from "@/lib/formato";
import { obterAgenda, type EventoAgenda } from "@/lib/agenda";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { inicioDaSemana, listarMarcadores, type Marcador } from "@/modulos/agenda";
import { nomeDaPessoa } from "@/modulos/atividades";
import { somarDias } from "@/modulos/casal-calculo";
import { ROTULO_FAIXA } from "@/modulos/casal-calculo";
import { DATA_CASAMENTO, diasAte, montarInicio, type ResumoInicio } from "@/modulos/inicio";
import { BLOCOS_INICIO, COOKIE_ORDEM_INICIO, GRUPO_BLOCO, ROTULO_BLOCO, ordenarBlocos, type BlocoInicio } from "@/modulos/preferencias";
import { alternarBlocoAcao } from "./acoes-inicio";
import { AgendaSemana } from "./agenda/AgendaSemana";
import { mesCurto, nomeDoMes, Saldo } from "./casal/componentes";
import { LinhaVagas } from "./convidados/ResumoConvidados";
import { OrdenarWidgets } from "./OrdenarWidgets";

export const metadata = { title: "Início · Casamento S&P" };

type Tamanho = "inteiro" | "metade" | "terco";

/** Largura de cada widget no computador (no celular, todos ocupam a linha inteira). */
const TAMANHO_BLOCO: Record<BlocoInicio, Tamanho> = {
  contagem: "inteiro",
  agenda_semana: "inteiro",
  convidados_numeros: "inteiro",
  convidados_vagas: "metade",
  convidados_respostas: "metade",
  convidados_familias: "metade",
  financeiro_contratos: "metade",
  financeiro_pagamentos: "metade",
  casal_hoje: "metade",
  casal_projecao: "inteiro",
  casal_categorias: "metade",
  casal_investimentos: "metade",
  avisos: "metade",
};

/** Moldura de um widget: título, link, botão de esconder e o conteúdo. */
function Widget({
  id,
  titulo,
  subtitulo,
  href,
  rotuloLink = "Ver",
  tamanho = "metade",
  children,
}: {
  id: BlocoInicio;
  titulo: string;
  subtitulo?: string;
  href?: string;
  rotuloLink?: string;
  tamanho?: Tamanho;
  children: ReactNode;
}) {
  return (
    <section className={`cartao widget widget-${tamanho}`} aria-labelledby={`w-${id}`}>
      <header className="widget-cabeca">
        <div>
          <h2 id={`w-${id}`}>{titulo}</h2>
          {subtitulo && <p className="widget-sub">{subtitulo}</p>}
        </div>
        <div className="widget-acoes">
          {href && (
            <Link href={href} className="painel-link">
              {rotuloLink} <Icone nome="seta" tamanho={16} />
            </Link>
          )}
          <form action={alternarBlocoAcao}>
            <input type="hidden" name="bloco" value={id} />
            <input type="hidden" name="visivel" value="nao" />
            <button type="submit" className="botao-icone widget-fechar" aria-label={`Esconder ${titulo}`} title="Esconder do início">
              <Icone nome="fechar" tamanho={16} />
            </button>
          </form>
        </div>
      </header>
      {children}
    </section>
  );
}

function Indicador({ rotulo, valor, nota, classe, href }: { rotulo: string; valor: string; nota?: string; classe?: string; href?: string }) {
  const conteudo = (
    <>
      <span className="indicador-rotulo">{rotulo}</span>
      <strong className="indicador-valor">{valor}</strong>
      {nota && <span className="indicador-nota">{nota}</span>}
    </>
  );
  return href ? (
    <Link href={href} className={`indicador indicador-link ${classe ?? ""}`}>
      {conteudo}
    </Link>
  ) : (
    <div className={`indicador ${classe ?? ""}`}>{conteudo}</div>
  );
}

export default async function PaginaInicio() {
  const email = await exigirUsuario();
  const hoje = hojeIso();
  const dados = await montarInicio(obterPlanilha(), email, hoje);
  const { visibilidade } = dados;
  // A ordem é do aparelho (cookie); o que aparece ou não é da conta (planilha).
  const ordem = ordenarBlocos((await cookies()).get(COOKIE_ORDEM_INICIO)?.value);
  const visiveis = ordem.filter((b) => visibilidade[b]);
  const escondidos = BLOCOS_INICIO.filter((b) => !visibilidade[b]);
  const agenda = visibilidade.agenda_semana ? await carregarAgendaSemana(hoje) : null;

  return (
    <div className="inicio">
      <OrdenarWidgets
        todos={ordem}
        padrao={[...BLOCOS_INICIO]}
        itens={visiveis.map((id) => ({
          id,
          tamanho: TAMANHO_BLOCO[id],
          rotulo: ROTULO_BLOCO[id],
          conteudo: <WidgetPorId id={id} dados={dados} hoje={hoje} email={email} agenda={agenda} />,
        }))}
      />

      {visiveis.length === 0 && (
        <p className="vazio">Todos os widgets estão escondidos. Escolha o que mostrar logo abaixo.</p>
      )}

      <details className="personalizar" open={escondidos.length > 0 && visiveis.length === 0}>
        <summary>
          <Icone nome="ajustes" tamanho={16} /> Personalizar o painel
          {escondidos.length > 0 && <span className="etiqueta">{escondidos.length} escondido{escondidos.length === 1 ? "" : "s"}</span>}
        </summary>
        <p className="texto-suave">Ligue e desligue cada widget. Vale só para a sua conta, no celular e no computador.</p>
        <p className="texto-suave">
          Para mudar a ordem: no computador, clique, segure e arraste o widget; no celular, toque e segure até os widgets
          tremerem. A ordem fica guardada em cada aparelho.
        </p>
        {(["Casamento", "Agenda", "Convidados", "Financeiro do casamento", "Lançamentos Casal"] as const).map((grupo) => (
          <div key={grupo} className="personalizar-grupo">
            <h3>{grupo}</h3>
            <ul>
              {BLOCOS_INICIO.filter((b) => GRUPO_BLOCO[b] === grupo).map((bloco) => (
                <li key={bloco}>
                  <span>{ROTULO_BLOCO[bloco]}</span>
                  <form action={alternarBlocoAcao}>
                    <input type="hidden" name="bloco" value={bloco} />
                    <input type="hidden" name="visivel" value={visibilidade[bloco] ? "nao" : "sim"} />
                    <button
                      type="submit"
                      className="interruptor"
                      role="switch"
                      aria-checked={visibilidade[bloco]}
                      aria-label={`Mostrar ${ROTULO_BLOCO[bloco]}`}
                    >
                      <i />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </details>
    </div>
  );
}

interface DadosAgendaSemana {
  eventos: EventoAgenda[];
  marcadores: Marcador[];
  erro: string;
}

/** Esta semana e a próxima (domingo a sábado), para o widget alternar sem recarregar. */
async function carregarAgendaSemana(hoje: string): Promise<DadosAgendaSemana> {
  const inicio = inicioDaSemana(hoje);
  try {
    const [eventos, marcadores] = await Promise.all([
      obterAgenda().listar(inicio, somarDias(inicio, 13)),
      listarMarcadores(obterPlanilha()),
    ]);
    return { eventos, marcadores, erro: "" };
  } catch (erro) {
    return { eventos: [], marcadores: [], erro: erro instanceof Error ? erro.message : "Não deu para ler a agenda." };
  }
}

function WidgetPorId({
  id,
  dados,
  hoje,
  email,
  agenda,
}: {
  id: BlocoInicio;
  dados: ResumoInicio;
  hoje: string;
  email: string;
  agenda: DadosAgendaSemana | null;
}) {
  const { convidados: t, casal } = dados;
  switch (id) {
    case "agenda_semana":
      return (
        <Widget id={id} titulo="Agenda da semana" subtitulo="Os compromissos dos dois" href="/agenda" rotuloLink="Agenda" tamanho="inteiro">
          {!agenda || agenda.erro ? (
            <p className="texto-suave">{agenda?.erro || "Não deu para ler a agenda."}</p>
          ) : (
            <AgendaSemana eventos={agenda.eventos} marcadores={agenda.marcadores} hoje={hoje} />
          )}
        </Widget>
      );

    case "contagem": {
      const dias = diasAte(DATA_CASAMENTO, hoje);
      const [ano, mes, dia] = DATA_CASAMENTO.split("-");
      return (
        <section className="contagem-casamento widget widget-inteiro" aria-label="Contagem para o casamento">
          <form action={alternarBlocoAcao} className="contagem-fechar">
            <input type="hidden" name="bloco" value="contagem" />
            <input type="hidden" name="visivel" value="nao" />
            <button type="submit" className="botao-icone widget-fechar" aria-label="Esconder a contagem" title="Esconder do início">
              <Icone nome="fechar" tamanho={16} />
            </button>
          </form>
          <p className="sobretitulo">Sophia &amp; Pedro</p>
          {dias > 0 ? (
            <>
              <p className="contagem-numero">
                {dias}
                <small>{dias === 1 ? " dia" : " dias"}</small>
              </p>
              <p className="contagem-texto">para o grande dia</p>
            </>
          ) : (
            <p className="contagem-numero contagem-hoje">{dias === 0 ? "É hoje!" : "Casados!"}</p>
          )}
          <p className="contagem-data">
            {dia} · {mes} · {ano}
          </p>
        </section>
      );
    }

    case "convidados_numeros":
      return (
        <Widget id={id} titulo="Convidados" href="/convidados" rotuloLink="Lista" tamanho="inteiro">
          <div className="indicadores">
            <Indicador rotulo="Pagantes" valor={formatar(t.pagantes, "numero")} nota="adultos, mais de 10 anos" href="/convidados?tipo=adulto" />
            <Indicador rotulo="Não pagantes" valor={formatar(t.naoPagantes, "numero")} nota="crianças até 10 anos" href="/convidados?tipo=crianca" />
            <Indicador rotulo="Confirmados" valor={formatar(t.confirmados, "numero")} nota={`de ${t.total} convidados`} href="/convidados?presenca=confirmado" />
            <Indicador
              rotulo={t.vagasRestantes >= 0 ? "Vagas livres" : "Acima do contrato"}
              valor={formatar(Math.abs(t.vagasRestantes), "numero")}
              nota={`+${t.extrasDisponiveis} extras de ${t.extrasPermitidos}`}
              classe={t.vagasRestantes < 0 ? "indicador-alerta" : ""}
              href="/convidados"
            />
          </div>
        </Widget>
      );

    case "convidados_vagas":
      return (
        <Widget id={id} titulo="Vagas do buffet" subtitulo="Pagantes contra os 200 do contrato (+15% de margem)" href="/convidados">
          <LinhaVagas totais={t} semCartao comNota={false} compacta />
        </Widget>
      );

    case "convidados_respostas": {
      const r = dados.respostas;
      return (
        <Widget id={id} titulo="Respostas" subtitulo={`${r.confirmados + r.naoVao} de ${t.total} responderam`} href="/convidados">
          <BarraSegmentada
            unidade="convidados"
            partes={[
              { rotulo: "Confirmados", valor: r.confirmados, classe: "serie-1", href: "/convidados?presenca=confirmado" },
              { rotulo: "Sem resposta", valor: r.pendentes, classe: "serie-neutra", href: "/convidados?presenca=pendente" },
              { rotulo: "Não vão", valor: r.naoVao, classe: "serie-2", href: "/convidados?presenca=nao_vai" },
            ]}
          />
          <TabelaDados
            cabecalho={["Resposta", "Convidados"]}
            linhas={[["Confirmados", r.confirmados], ["Sem resposta", r.pendentes], ["Não vão", r.naoVao]]}
          />
        </Widget>
      );
    }

    case "convidados_familias":
      return (
        <Widget id={id} titulo="Convidados por família" subtitulo="As maiores famílias da lista" href="/familias">
          {dados.familias.length === 0 ? (
            <p className="texto-suave">Ligue convidados a famílias para ver aqui.</p>
          ) : (
            <>
              <BarrasRanking
                itens={dados.familias.map((f) => ({ ...f, href: f.id === "outros" ? "/familias" : `/familias/${f.id}` }))}
                formato="pessoas"
              />
              <TabelaDados
                cabecalho={["Família", "Convidados", "Confirmados"]}
                linhas={dados.familias.map((f) => [f.rotulo, f.valor, f.detalhe ?? ""])}
              />
            </>
          )}
        </Widget>
      );

    case "financeiro_contratos": {
      const tf = dados.totaisFinanceiro;
      return (
        <Widget id={id} titulo="Contratos do casamento" subtitulo="Quanto já foi pago de cada contrato" href="/financeiro-casamento">
          {dados.contratos.length === 0 ? (
            <p className="texto-suave">Nenhum contrato cadastrado.</p>
          ) : (
            <>
              <div className="indicadores indicadores-dois">
                <Indicador rotulo="Pago" valor={formatarReais(tf.pago)} classe="indicador-pago" href="/financeiro-casamento" />
                <Indicador rotulo="Falta pagar" valor={formatarReais(tf.restante)} classe="indicador-falta" href="/financeiro-casamento" />
              </div>
              <Medidor
                valor={tf.pago}
                total={tf.valorTotal}
                formato="reais"
                titulo="Todos os contratos"
                href="/financeiro-casamento"
                classe="medidor-pago"
                rodape={<span>{Math.round(tf.valorTotal > 0 ? (tf.pago / tf.valorTotal) * 100 : 0)}% pago de {formatarReais(tf.valorTotal)}</span>}
              />
              <ul className="lista-medidores">
                {dados.contratos.map((r) => (
                  <li key={r.contrato.id}>
                    <Link href={`/financeiro-casamento/${r.contrato.id}`} className="medidor-nome">
                      {r.contrato.nome}
                    </Link>
                    <Medidor
                      valor={r.quitado ? r.contrato.valorTotal : r.pago}
                      total={r.contrato.valorTotal}
                      formato="reais"
                      titulo={r.contrato.nome}
                      href={`/financeiro-casamento/${r.contrato.id}`}
                      classe="medidor-pago"
                    />
                    <span className="medidor-numero">{r.quitado ? "Quitado" : `faltam ${formatarReais(r.saldo)}`}</span>
                  </li>
                ))}
              </ul>
              <TabelaDados
                cabecalho={["Contrato", "Pago", "Falta", "Total"]}
                linhas={dados.contratos.map((r) => [r.contrato.nome, formatarReais(r.pago), r.quitado ? "Quitado" : formatarReais(r.saldo), formatarReais(r.contrato.valorTotal)])}
              />
            </>
          )}
        </Widget>
      );
    }

    case "financeiro_pagamentos": {
      const meses = dados.pagamentosPorMes.slice(-12);
      return (
        <Widget id={id} titulo="Pagamentos por mês" subtitulo="Quanto foi pago dos contratos em cada mês" href="/financeiro-casamento">
          {meses.length === 0 ? (
            <p className="texto-suave">Nenhum pagamento registrado ainda.</p>
          ) : (
            <>
              <Colunas
                formato="reais"
                rotuloValor="pagos"
                dados={meses.map((m) => ({ rotulo: mesCurto(m.mes), titulo: nomeDoMes(m.mes), valor: m.valor, destaque: m.mes === hoje.slice(0, 7), href: "/financeiro-casamento" }))}
              />
              <TabelaDados cabecalho={["Mês", "Pago"]} linhas={meses.map((m) => [nomeDoMes(m.mes), formatarReais(m.valor)])} />
            </>
          )}
        </Widget>
      );
    }

    case "casal_hoje":
      return (
        <Widget id={id} titulo="Casal hoje" href="/casal" rotuloLink={casal.configurado ? "Dia a dia" : "Começar"}>
          {!casal.configurado ? (
            <p className="texto-suave">Informe o saldo de hoje nos Lançamentos Casal para ver aqui.</p>
          ) : (
            <>
              <div className="saldos-casal">
                <Link href="/casal" className={`saldo-chip saldo-chip-link faixa-${casal.faixaHoje}`}>
                  <span>Saldo hoje</span>
                  <strong>{formatarReais(casal.saldoHoje)}</strong>
                </Link>
                <Link href="/casal" className={`saldo-chip saldo-chip-link faixa-${casal.faixaFimDoMes}`}>
                  <span>Fim do mês</span>
                  <strong>{formatarReais(casal.saldoFimDoMes)}</strong>
                </Link>
              </div>
              <Medidor
                valor={casal.diario.gastoAteOntem + casal.diario.gastoHoje}
                total={casal.diario.orcamento}
                formato="reais"
                titulo="Diário usado no mês"
                href="/casal"
                classe="serie-2"
                rodape={
                  <span>
                    Diário do mês: {formatarReais(casal.diario.gastoAteOntem + casal.diario.gastoHoje)} de {formatarReais(casal.diario.orcamento)} · hoje dá
                    para gastar <strong>{formatarReais(casal.diario.restaHoje)}</strong>
                  </span>
                }
              />
              {casal.pendentes > 0 && (
                <Link href="/casal" className="aviso-pendente">
                  {casal.pendentes} {casal.pendentes === 1 ? "conta fixa pendente" : "contas fixas pendentes"} de confirmar
                </Link>
              )}
            </>
          )}
        </Widget>
      );

    case "casal_projecao":
      return (
        <Widget id={id} titulo="Saldo projetado" subtitulo="Saldo do casal no fim de cada mês, com as cores da planilha" href="/casal/simulacao" rotuloLink="Simular" tamanho="inteiro">
          {!casal.configurado || casal.projecao.length === 0 ? (
            <p className="texto-suave">Informe o saldo de hoje nos Lançamentos Casal para ver a projeção.</p>
          ) : (
            <>
              <LinhaSaldo
                pontos={casal.projecao.map((m) => ({
                  rotulo: mesCurto(m.mes),
                  titulo: nomeDoMes(m.mes),
                  valor: m.saldoFinal,
                  faixa: m.faixa,
                  rotuloFaixa: ROTULO_FAIXA[m.faixa],
                  href: `/casal?mes=${m.mes}`,
                }))}
              />
              <TabelaDados
                cabecalho={["Mês", "Saldo no fim", "Performance"]}
                linhas={casal.projecao.map((m) => [nomeDoMes(m.mes), formatarReais(m.saldoFinal), formatarReais(m.performance)])}
              />
            </>
          )}
        </Widget>
      );

    case "casal_categorias":
      return (
        <Widget id={id} titulo="Gastos do mês" subtitulo={`Por categoria, em ${nomeDoMes(hoje.slice(0, 7), false)}`} href="/casal/categorias">
          {casal.gastosDoMes.length === 0 ? (
            <p className="texto-suave">Nenhum gasto lançado neste mês.</p>
          ) : (
            <>
              <BarrasRanking
                itens={casal.gastosDoMes.map((g) => ({ ...g, href: g.id === "outros" ? "/casal/categorias" : `/casal/categorias/${g.id}` }))}
                formato="reais"
                serie="serie-2"
                rotuloValor="no mês"
              />
              <TabelaDados cabecalho={["Categoria", "Gasto"]} linhas={casal.gastosDoMes.map((g) => [g.rotulo, formatarReais(g.valor)])} />
            </>
          )}
        </Widget>
      );

    case "casal_investimentos":
      return (
        <Widget id={id} titulo="Investimentos" subtitulo="Total guardado e quanto entrou por mês" href="/casal/investimentos">
          <div className="indicadores indicadores-dois">
            <Indicador rotulo="Total investido" valor={formatarReais(casal.totalInvestido)} classe="indicador-pago" href="/casal/investimentos" />
            <Indicador
              rotulo="Guardado este mês"
              valor={formatarReais(casal.guardadoPorMes.at(-1)?.valor ?? 0)}
            />
          </div>
          {casal.guardadoPorMes.some((m) => m.valor !== 0) ? (
            <>
              <Colunas
                formato="reais"
                serie="serie-3"
                rotuloValor="guardados"
                dados={casal.guardadoPorMes.map((m) => ({ rotulo: mesCurto(m.mes), titulo: nomeDoMes(m.mes), valor: m.valor, href: "/casal/investimentos" }))}
              />
              <TabelaDados cabecalho={["Mês", "Guardado"]} linhas={casal.guardadoPorMes.map((m) => [nomeDoMes(m.mes), formatarReais(m.valor)])} />
            </>
          ) : (
            <p className="texto-suave">Os aportes aparecem aqui mês a mês.</p>
          )}
        </Widget>
      );

    case "avisos":
      return (
        <Widget id={id} titulo="Últimos avisos" href="/avisos" rotuloLink="Todos">
          {dados.avisos.length === 0 ? (
            <p className="texto-suave">Nada por aqui ainda.</p>
          ) : (
            <ul className="avisos-mini">
              {dados.avisos.map((a) => {
                const voce = a.autor.toLowerCase() === email.toLowerCase();
                return (
                  <li key={a.id}>
                    <Link href={a.link}>
                      <span className={`avatar ${voce ? "avatar-voce" : ""}`} aria-hidden="true">
                        {nomeDaPessoa(a.autor).charAt(0)}
                      </span>
                      <span>
                        <strong>{voce ? "Você" : nomeDaPessoa(a.autor)}</strong> {a.mensagem}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Widget>
      );
  }
}
