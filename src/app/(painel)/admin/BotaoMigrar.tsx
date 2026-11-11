"use client";

import Link from "next/link";
import { useActionState } from "react";
import { formatarReais } from "@/lib/formato";
import { ROTULO_PARTE } from "@/modulos/migracao";
import { migrarAcao, type EstadoMigracao } from "./acoes";

export function BotaoMigrar() {
  const [estado, executar, migrando] = useActionState<EstadoMigracao>(migrarAcao, null);
  const r = estado?.relatorio;

  if (r) {
    const feita = (parte: keyof typeof ROTULO_PARTE) => !r.puladas.includes(parte);
    return (
      <div className="cartao">
        <p>✅ Dados trazidos para o app.</p>
        <ul>
          {feita("convidados") && (
            <li>
              Convidados: {r.adultos} adultos e {r.criancas} crianças
              {r.reservados > 0 && ` (inclui ${r.reservados} vagas "RESERVADO")`}
            </li>
          )}
          {feita("financeiro") && (
            <li>
              Financeiro: {r.contratos} contratos e {r.pagamentos} pagamentos (buffet pago:{" "}
              {formatarReais(r.totalPagoBuffet)})
            </li>
          )}
          {feita("cortejo") && (
            <li>
              Cortejo: {r.paresCortejo} pares em {r.blocosCortejo.length} blocos ({r.blocosCortejo.join(", ")})
            </li>
          )}
        </ul>
        {r.puladas.length > 0 && (
          <p className="texto-suave">
            Já estavam no app e não foram mexidos: {r.puladas.map((p) => ROTULO_PARTE[p]).join(", ")}.
          </p>
        )}
        {feita("convidados") && r.repetidos.length > 0 && (
          <p className="alerta">
            Nomes que aparecem mais de uma vez (entraram todos, confira se são pessoas diferentes):{" "}
            {r.repetidos.map((x) => `${x.nome} (${x.vezes}×)`).join(", ")}.{" "}
            <Link href={`/convidados?busca=${encodeURIComponent(r.repetidos[0].nome)}`}>conferir</Link>
          </p>
        )}
        <p>
          <Link href="/">Ir para o início →</Link>
        </p>
      </div>
    );
  }

  return (
    <form
      action={executar}
      onSubmit={(evento) => {
        if (
          !window.confirm(
            "Trazer para o app os dados das abas que vocês usam hoje? As abas de vocês não são alteradas, e o que já estiver no app não é duplicado.",
          )
        ) {
          evento.preventDefault();
        }
      }}
    >
      {estado?.erro && (
        <p className="erro" role="alert" style={{ marginBottom: "1rem" }}>
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={migrando}>
        {migrando ? "Trazendo os dados… (pode levar alguns segundos)" : "Trazer os dados para o app"}
      </button>
    </form>
  );
}
