import Link from "next/link";
import { formatarData, formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { CAPACIDADE_CONTRATADA } from "@/modulos/convidados";
import { nomeDoMes } from "@/modulos/financeiro-casados";
import { montarInicio } from "@/modulos/inicio";
import { BLOCOS_INICIO, ROTULO_BLOCO } from "@/modulos/preferencias";
import { alternarBlocoAcao } from "./acoes-inicio";

export const metadata = { title: "Início · Casamento S&P" };

export default async function PaginaInicio() {
  const email = await exigirUsuario();
  const hoje = hojeIso();
  const { visibilidade, convidados, buffet, casadosMesAtual } = await montarInicio(
    obterPlanilha(),
    email,
    hoje,
  );
  const nenhumVisivel = BLOCOS_INICIO.every((b) => !visibilidade[b]);

  return (
    <>
      <h1>Olá! Faltam {diasAte("2027-07-25", hoje)} dias para o casamento 💍</h1>

      {visibilidade.convidados && (
        <section>
          <div className="titulo-secao">
            <h2>Convidados</h2>
            <Link href="/convidados">ver lista →</Link>
          </div>
          {convidados.capacidadeExcedida && (
            <p className="alerta">⚠️ Os pagantes passaram dos {CAPACIDADE_CONTRATADA} contratados.</p>
          )}
          <div className="numeros">
            <div className="numero">
              <strong>{convidados.confirmados}</strong>
              <span>confirmados</span>
            </div>
            <div className="numero">
              <strong>{convidados.pendentes}</strong>
              <span>pendentes</span>
            </div>
            <div className="numero">
              <strong>{convidados.naoVao}</strong>
              <span>não vão</span>
            </div>
            <div className="numero">
              <strong>{convidados.vagasRestantes}</strong>
              <span>vagas de {CAPACIDADE_CONTRATADA}</span>
            </div>
          </div>
        </section>
      )}

      {visibilidade.buffet && (
        <section>
          <div className="titulo-secao">
            <h2>Buffet</h2>
            <Link href={buffet ? `/financeiro-casamento/${buffet.contrato.id}` : "/financeiro-casamento"}>
              ver pagamentos →
            </Link>
          </div>
          {!buffet ? (
            <p className="texto-suave">Nenhum contrato chamado “Buffet” cadastrado.</p>
          ) : (
            <>
              {buffet.prazoVencido && <p className="alerta">⚠️ O prazo do buffet já passou.</p>}
              <div className="numeros">
                <div className="numero">
                  <strong>{formatarReais(buffet.pago)}</strong>
                  <span>pago</span>
                </div>
                <div className="numero">
                  <strong>{buffet.quitado ? "Quitado ✓" : formatarReais(buffet.saldo)}</strong>
                  <span>restante</span>
                </div>
                {!buffet.quitado && (
                  <div className="numero">
                    <strong>{formatarReais(buffet.valorMensal)}</strong>
                    <span>por mês até {formatarData(buffet.contrato.prazo)}</span>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {visibilidade.financeiro_casados && (
        <section>
          <div className="titulo-secao">
            <h2>Financeiro Casados</h2>
            <Link href="/financeiro-casados">ver lançamentos →</Link>
          </div>
          <div className="numeros">
            <div className="numero">
              <strong>{formatarReais(casadosMesAtual.saldo)}</strong>
              <span>saldo de {nomeDoMes(casadosMesAtual.mes)}</span>
            </div>
          </div>
        </section>
      )}

      {nenhumVisivel && (
        <p className="vazio">Todos os blocos estão escondidos. Escolha o que mostrar abaixo.</p>
      )}

      <details style={{ marginTop: "2rem" }}>
        <summary className="texto-suave">Personalizar a tela inicial</summary>
        <ul className="lista" style={{ marginTop: "0.75rem" }}>
          {BLOCOS_INICIO.map((bloco) => (
            <li key={bloco} className="item">
              <div className="item-principal">{ROTULO_BLOCO[bloco]}</div>
              <form action={alternarBlocoAcao}>
                <input type="hidden" name="bloco" value={bloco} />
                <input type="hidden" name="visivel" value={visibilidade[bloco] ? "nao" : "sim"} />
                <button type="submit" className={visibilidade[bloco] ? "secundario" : ""}>
                  {visibilidade[bloco] ? "Esconder" : "Mostrar"}
                </button>
              </form>
            </li>
          ))}
        </ul>
        <p className="texto-suave">Essa escolha vale só para você, no celular e no computador.</p>
      </details>
    </>
  );
}

function diasAte(dataIso: string, hoje: string): number {
  return Math.round((Date.parse(dataIso) - Date.parse(hoje)) / 86_400_000);
}
