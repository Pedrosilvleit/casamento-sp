import { formatarData, formatarReais } from "@/lib/formato";
import type { ResumoContrato } from "@/modulos/financeiro-casamento";

/** Números de um contrato: pago, saldo, meses restantes e valor mensal necessário. */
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
      <div className="numeros">
        <div className="numero">
          <strong>{formatarReais(resumo.pago)}</strong>
          <span>pago de {formatarReais(contrato.valorTotal)}</span>
        </div>
        <div className="numero">
          <strong>{resumo.quitado ? "Quitado ✓" : formatarReais(resumo.saldo)}</strong>
          <span>{resumo.quitado ? "nada a pagar" : "falta pagar"}</span>
        </div>
        {!resumo.quitado && (
          <>
            <div className="numero">
              <strong>{formatarReais(resumo.valorMensal)}</strong>
              <span>por mês necessário</span>
            </div>
            <div className="numero">
              <strong>{resumo.meses}</strong>
              <span>meses até {formatarData(contrato.prazo)}</span>
            </div>
          </>
        )}
      </div>
    </>
  );
}
