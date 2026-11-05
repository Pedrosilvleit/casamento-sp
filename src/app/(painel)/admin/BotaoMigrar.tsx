"use client";

import Link from "next/link";
import { useActionState } from "react";
import { formatarReais } from "@/lib/formato";
import { migrarAcao, type EstadoMigracao } from "./acoes";

export function BotaoMigrar() {
  const [estado, executar, migrando] = useActionState<EstadoMigracao>(migrarAcao, null);
  const r = estado?.relatorio;

  if (r) {
    return (
      <div className="cartao">
        <p>✅ Migração concluída.</p>
        <ul>
          <li>
            Convidados: {r.adultos} adultos e {r.criancas} crianças
            {r.reservados > 0 && ` (inclui ${r.reservados} vagas "RESERVADO")`}
          </li>
          <li>
            Financeiro: {r.contratos} contratos e {r.pagamentos} pagamentos (buffet pago:{" "}
            {formatarReais(r.totalPagoBuffet)})
          </li>
          <li>
            Cortejo: {r.paresCortejo} pares em {r.blocosCortejo.length} blocos ({r.blocosCortejo.join(", ")})
          </li>
        </ul>
        {r.repetidos.length > 0 && (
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
        if (!window.confirm("Migrar os dados das abas antigas para as abas novas? Isso só pode ser feito uma vez.")) {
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
        {migrando ? "Migrando… (pode levar alguns segundos)" : "Migrar dados da planilha antiga"}
      </button>
    </form>
  );
}
