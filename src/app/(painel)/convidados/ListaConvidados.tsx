import Link from "next/link";
import { formatarData } from "@/lib/formato";
import type { Convidado } from "@/modulos/convidados";
import { BotaoPresenca } from "./BotaoPresenca";

/** Lista de convidados com o botão de presença. Usada em Convidados e na tela da família. */
export function ListaConvidados({
  convidados,
  nomesFamilias = {},
  voltarPara,
}: {
  convidados: Convidado[];
  nomesFamilias?: Record<string, string>;
  voltarPara?: string;
}) {
  if (convidados.length === 0) return <p className="vazio">Nenhum convidado encontrado.</p>;

  return (
    <ul className="lista">
      {convidados.map((c) => {
        const href = `/convidados/${c.id}${voltarPara ? `?voltar=${encodeURIComponent(voltarPara)}` : ""}`;
        return (
          <li key={c.id} className="item">
            <div className="item-principal">
              <Link href={href}>{c.nome}</Link>
              <div className="item-detalhe">
                {c.tipo === "crianca" && (
                  <span className="etiqueta">{c.ate10Anos ? "Criança até 10" : "Criança (paga)"}</span>
                )}
                {c.familiaId && nomesFamilias[c.familiaId] && (
                  <span className="etiqueta">{nomesFamilias[c.familiaId]}</span>
                )}
                {c.dataResposta && <span>respondeu em {formatarData(c.dataResposta)}</span>}
                {c.observacao && <span>· {c.observacao}</span>}
              </div>
            </div>
            <BotaoPresenca id={c.id} presenca={c.presenca} />
          </li>
        );
      })}
    </ul>
  );
}
