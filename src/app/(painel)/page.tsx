import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { exigirUsuario } from "@/lib/sessao";
import { obterPlanilha } from "@/lib/planilha";
import type { Totais } from "@/modulos/convidados";
import type { ResumoContrato } from "@/modulos/financeiro-casamento";
import { DATA_CASAMENTO, diasAte, montarInicio, type ResumoCasalInicio } from "@/modulos/inicio";
import { BLOCOS_INICIO, ROTULO_BLOCO } from "@/modulos/preferencias";
import { alternarBlocoAcao } from "./acoes-inicio";
import { LinhaVagas } from "./convidados/ResumoConvidados";

export const metadata = { title: "Início · Casamento S&P" };

const pct = (parte: number, todo: number) => (todo > 0 ? Math.min(100, (parte / todo) * 100) : 0);

export default async function PaginaInicio() {
  const email = await exigirUsuario();
  const hoje = hojeIso();
  const { visibilidade, convidados, buffet, casal } = await montarInicio(
    obterPlanilha(),
    email,
    hoje,
  );
  const nenhumVisivel = BLOCOS_INICIO.every((b) => !visibilidade[b]);

  return (
    <div className="inicio">
      <Contagem dias={diasAte(DATA_CASAMENTO, hoje)} />

      {visibilidade.convidados && <PainelConvidados totais={convidados} />}

      {(visibilidade.buffet || visibilidade.financeiro_casados) && (
        <div className="inicio-dupla">
          {visibilidade.buffet && <PainelBuffet buffet={buffet} />}
          {visibilidade.financeiro_casados && <PainelCasal casal={casal} />}
        </div>
      )}

      {nenhumVisivel && (
        <p className="vazio">Todos os painéis estão escondidos. Escolha o que mostrar em “Personalizar”.</p>
      )}

      <details className="personalizar">
        <summary>
          <Icone nome="ajustes" tamanho={16} /> Personalizar o início
        </summary>
        <p className="texto-suave">Escolha o que aparece para você. Vale só para a sua conta.</p>
        <ul>
          {BLOCOS_INICIO.map((bloco) => (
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
      </details>
    </div>
  );
}

function Contagem({ dias }: { dias: number }) {
  const [ano, mes, dia] = DATA_CASAMENTO.split("-");
  return (
    <section className="contagem-casamento" aria-label="Contagem para o casamento">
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

function CabecalhoPainel({ titulo, href, rotulo }: { titulo: string; href: string; rotulo: string }) {
  return (
    <div className="painel-cabeca">
      <h2>{titulo}</h2>
      <Link href={href} className="painel-link">
        {rotulo} <Icone nome="seta" tamanho={16} />
      </Link>
    </div>
  );
}

function PainelConvidados({ totais }: { totais: Totais }) {
  const respondidos = totais.confirmados + totais.naoVao;
  return (
    <section className="cartao painel-inicio">
      <CabecalhoPainel titulo="Convidados" href="/convidados" rotulo="Ver lista" />

      <div className="pagantes">
        <div className="pagante pagante-sim">
          <strong>{totais.pagantes}</strong>
          <span>Pagantes</span>
          <small>adultos · mais de 10 anos</small>
        </div>
        <div className="pagante pagante-nao">
          <strong>{totais.naoPagantes}</strong>
          <span>Não pagantes</span>
          <small>crianças · até 10 anos</small>
        </div>
      </div>

      <LinhaVagas totais={totais} semCartao comNota={false} compacta />

      <div className="respostas">
        <div className="respostas-topo">
          <span className="rotulo">Respostas</span>
          <span className="texto-suave">
            {respondidos} de {totais.total} responderam
          </span>
        </div>
        <div className="barra barra-respostas" role="img" aria-label={`${totais.confirmados} confirmados, ${totais.pendentes} sem resposta, ${totais.naoVao} não vão`}>
          <span className="resp-confirmado" style={{ width: `${pct(totais.confirmados, totais.total)}%` }} />
          <span className="resp-nao" style={{ width: `${pct(totais.naoVao, totais.total)}%` }} />
        </div>
        <ul className="legenda">
          <li>
            <i className="ponto resp-confirmado" />
            <strong>{totais.confirmados}</strong> confirmados
          </li>
          <li>
            <i className="ponto ponto-livre" />
            <strong>{totais.pendentes}</strong> sem resposta
          </li>
          <li>
            <i className="ponto resp-nao" />
            <strong>{totais.naoVao}</strong> não vão
          </li>
        </ul>
      </div>
    </section>
  );
}

function PainelBuffet({ buffet }: { buffet?: ResumoContrato }) {
  if (!buffet) {
    return (
      <section className="cartao painel-inicio">
        <CabecalhoPainel titulo="Buffet" href="/financeiro-casamento" rotulo="Financeiro" />
        <p className="texto-suave">Cadastre um contrato chamado “Buffet” para acompanhar aqui.</p>
      </section>
    );
  }
  const total = buffet.contrato.valorTotal;
  const feito = pct(buffet.pago, total);
  return (
    <section className="cartao painel-inicio">
      <CabecalhoPainel titulo="Buffet" href={`/financeiro-casamento/${buffet.contrato.id}`} rotulo="Pagamentos" />
      {buffet.prazoVencido && (
        <p className="alerta">
          <Icone nome="alerta" tamanho={16} /> O prazo do buffet ({formatarData(buffet.contrato.prazo)}) já passou.
        </p>
      )}
      <p className={`valor-destaque ${buffet.quitado ? "texto-pago" : "texto-falta"}`}>
        {buffet.quitado ? "Quitado" : formatarReais(buffet.saldo)}
        {!buffet.quitado && <small> faltam</small>}
      </p>
      <div className="barra barra-pago" role="img" aria-label={`${Math.round(feito)}% pago`}>
        <span style={{ width: `${feito}%` }} />
      </div>
      <p className="dinheiro-legenda">
        <span>
          <strong className="texto-pago">{formatarReais(buffet.pago)}</strong> pagos
        </span>
        <span>
          {Math.round(feito)}% de {formatarReais(total)}
        </span>
      </p>
      {!buffet.quitado && !buffet.prazoVencido && (
        <p className="dica">
          <strong>{formatarReais(buffet.valorMensal)}</strong> por mês até {formatarData(buffet.contrato.prazo)}
        </p>
      )}
    </section>
  );
}

function PainelCasal({ casal }: { casal: ResumoCasalInicio }) {
  if (!casal.configurado) {
    return (
      <section className="cartao painel-inicio">
        <CabecalhoPainel titulo="Lançamentos Casal" href="/casal" rotulo="Começar" />
        <p className="texto-suave">Informe o saldo de hoje para acompanhar o dia a dia e as projeções do casal.</p>
      </section>
    );
  }
  return (
    <section className="cartao painel-inicio">
      <CabecalhoPainel titulo="Lançamentos Casal" href="/casal" rotulo="Dia a dia" />
      <div className="saldos-casal">
        <div className={`saldo-chip faixa-${casal.faixaHoje}`}>
          <span>Saldo hoje</span>
          <strong>{formatarReais(casal.saldoHoje)}</strong>
        </div>
        <div className={`saldo-chip faixa-${casal.faixaFimDoMes}`}>
          <span>Fim do mês</span>
          <strong>{formatarReais(casal.saldoFimDoMes)}</strong>
        </div>
      </div>
      <p className="dica">
        Dá para gastar <strong>{formatarReais(casal.diario.disponivelPorDia)}</strong> por dia até o fim do mês
        {casal.diario.diasRestantes > 0 && ` (${casal.diario.diasRestantes} dias)`}.
      </p>
      {casal.pendentes > 0 && (
        <Link href="/casal" className="aviso-pendente">
          {casal.pendentes} {casal.pendentes === 1 ? "conta fixa pendente" : "contas fixas pendentes"} de confirmar
        </Link>
      )}
    </section>
  );
}
