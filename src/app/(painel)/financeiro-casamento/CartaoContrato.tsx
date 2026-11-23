import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { formatarData, formatarReais } from "@/lib/formato";
import type { ResumoContrato } from "@/modulos/financeiro-casamento";

const porcentagem = (pago: number, total: number) =>
  total > 0 ? Math.min(100, Math.max(0, (pago / total) * 100)) : 0;

/**
 * Pago (verde) × falta pagar (vermelho), com a barra de progresso do quanto já foi pago.
 * `grande` é a versão do topo da página (total de todos os contratos).
 */
export function ResumoPagamento({
  pago,
  total,
  falta,
  quitado = false,
  grande = false,
}: {
  pago: number;
  total: number;
  falta: number;
  quitado?: boolean;
  grande?: boolean;
}) {
  const feito = quitado ? 100 : porcentagem(pago, total);
  return (
    <div className={`resumo-pagamento${grande ? " resumo-pagamento-grande" : ""}`}>
      <div className="pago-falta">
        <div className="valor-pago">
          <span className="rotulo">Pago</span>
          <strong>{formatarReais(pago)}</strong>
        </div>
        <div className={`valor-falta${quitado ? " valor-quitado" : ""}`}>
          <span className="rotulo">{quitado ? "Situação" : "Falta pagar"}</span>
          <strong>{quitado ? "Quitado" : formatarReais(falta)}</strong>
        </div>
      </div>
      <div
        className="barra barra-pago"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(feito)}
        aria-label={`${Math.round(feito)}% pago`}
      >
        <span style={{ width: `${feito}%` }} />
      </div>
      <p className="pago-legenda">
        <strong>{Math.round(feito)}% pago</strong>
        <span>de {formatarReais(total)}</span>
      </p>
    </div>
  );
}

/** Valor de referência do contrato: o fechado; num planejado sem valor, o estimado. */
export const valorDeReferencia = (resumo: ResumoContrato) =>
  resumo.contrato.situacao === "planejado" && !(resumo.contrato.valorTotal > 0)
    ? resumo.contrato.valorOrcado
    : resumo.contrato.valorTotal;

/** Contrato fechado com valor orçado: economia (verde) ou quanto passou do orçado (vermelho). */
export function SeloOrcamento({ resumo }: { resumo: ResumoContrato }) {
  const { contrato } = resumo;
  if (contrato.situacao === "planejado" || !(contrato.valorOrcado > 0)) return null;
  const desvio = Math.round((contrato.valorOrcado - contrato.valorTotal) * 100) / 100;
  if (desvio === 0) return null;
  return desvio > 0 ? (
    <span className="etiqueta selo-economia">Economia de {formatarReais(desvio)}</span>
  ) : (
    <span className="etiqueta selo-estouro">+{formatarReais(-desvio)} sobre o orçado</span>
  );
}

/** Situação do contrato numa etiqueta: quitado, prazo vencido ou o valor por mês até o prazo. */
function SituacaoContrato({ resumo }: { resumo: ResumoContrato }) {
  if (resumo.contrato.situacao === "planejado") {
    return (
      <>
        <span className="etiqueta etiqueta-planejado">Planejado</span>
        <span className="etiqueta">
          estimado em {formatarReais(valorDeReferencia(resumo))} até {formatarData(resumo.contrato.prazo)}
        </span>
      </>
    );
  }
  if (resumo.quitado) return <span className="etiqueta etiqueta-quitado">Quitado</span>;
  if (resumo.prazoVencido) {
    return <span className="etiqueta etiqueta-vencido">Prazo vencido em {formatarData(resumo.contrato.prazo)}</span>;
  }
  return (
    <span className="etiqueta">
      {formatarReais(resumo.valorMensal)}/mês · {resumo.meses} {resumo.meses === 1 ? "mês" : "meses"} até{" "}
      {formatarData(resumo.contrato.prazo)}
    </span>
  );
}

/** Cartão de um contrato na lista do Financeiro Casamento. */
export function CartaoContrato({ resumo }: { resumo: ResumoContrato }) {
  const { contrato } = resumo;
  return (
    <article className="cartao cartao-contrato">
      <div className="contrato-cabeca">
        <div>
          <h2>
            <Link href={`/financeiro-casamento/${contrato.id}`}>{contrato.nome}</Link>
          </h2>
          <span className="etiquetas-contrato">
            <SituacaoContrato resumo={resumo} />
            <SeloOrcamento resumo={resumo} />
          </span>
        </div>
        {!resumo.quitado && (
          <Link href={`/financeiro-casamento/pagamentos/novo?contrato=${contrato.id}`} className="botao botao-pequeno">
            <Icone nome="mais" tamanho={16} /> Pagamento
          </Link>
        )}
      </div>
      <ResumoPagamento pago={resumo.pago} total={valorDeReferencia(resumo)} falta={resumo.saldo} quitado={resumo.quitado} />
      <Link href={`/financeiro-casamento/${contrato.id}`} className="contrato-ver">
        {resumo.pagamentos.length} {resumo.pagamentos.length === 1 ? "pagamento" : "pagamentos"} · ver detalhes
        <Icone nome="seta" tamanho={16} />
      </Link>
    </article>
  );
}

/** Aviso e números do contrato, na página dele. */
export function NumerosContrato({ resumo }: { resumo: ResumoContrato }) {
  const { contrato } = resumo;
  return (
    <>
      {resumo.prazoVencido && (
        <p className="alerta">
          ⚠️ O prazo ({formatarData(contrato.prazo)}) já passou e ainda faltam{" "}
          {formatarReais(resumo.saldo)}.
        </p>
      )}
      <section className="cartao">
        <ResumoPagamento
          pago={resumo.pago}
          total={valorDeReferencia(resumo)}
          falta={resumo.saldo}
          quitado={resumo.quitado}
          grande
        />
        {contrato.situacao === "planejado" ? (
          <p className="dica" style={{ marginTop: "0.9rem" }}>
            Item planejado, ainda sem contrato: estimado em <strong>{formatarReais(valorDeReferencia(resumo))}</strong>{" "}
            até {formatarData(contrato.prazo)}. Quando fechar, edite e mude a situação para “Em aberto”.
          </p>
        ) : !resumo.quitado && !resumo.prazoVencido && (
          <p className="dica" style={{ marginTop: "0.9rem" }}>
            <strong>{formatarReais(resumo.valorMensal)}</strong> por mês, nos próximos {resumo.meses}{" "}
            {resumo.meses === 1 ? "mês" : "meses"}, para quitar até {formatarData(contrato.prazo)}.
          </p>
        )}
      </section>
    </>
  );
}
