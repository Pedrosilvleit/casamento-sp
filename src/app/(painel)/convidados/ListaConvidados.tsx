import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { formatarData } from "@/lib/formato";
import { ehReservado, type Convidado } from "@/modulos/convidados";
import { BotaoPresenca } from "./BotaoPresenca";

export function enderecoEdicao(id: string, voltarPara?: string): string {
  return `/convidados/${id}${voltarPara ? `?voltar=${encodeURIComponent(voltarPara)}` : ""}`;
}

/** Uma linha de convidado: nome, etiquetas, presença (um toque) e o lápis para editar. */
export function LinhaConvidado({
  convidado: c,
  voltarPara,
  nomeFamilia,
}: {
  convidado: Convidado;
  voltarPara?: string;
  /** Mostra a família como etiqueta (quando a linha não está dentro do grupo da família). */
  nomeFamilia?: string;
}) {
  const href = enderecoEdicao(c.id, voltarPara);
  const reservado = ehReservado(c);
  const detalhes = [
    c.dataResposta && `respondeu em ${formatarData(c.dataResposta)}`,
    c.observacao,
  ].filter(Boolean);

  return (
    <li className={`convidado${reservado ? " convidado-reservado" : ""}`}>
      <div className="convidado-principal">
        <Link href={href} className="convidado-nome">
          {reservado ? (
            <mark className="marca-reservado">{c.nome}</mark>
          ) : c.fornecedor ? (
            <mark className="marca-fornecedor">{c.nome}</mark>
          ) : (
            c.nome
          )}
        </Link>
        {(c.tipo === "crianca" || c.fornecedor || nomeFamilia || detalhes.length > 0) && (
          <div className="convidado-detalhe">
            {c.fornecedor && <span className="etiqueta etiqueta-fornecedor">Fornecedor</span>}
            {c.tipo === "crianca" && <span className="etiqueta etiqueta-crianca">Criança</span>}
            {nomeFamilia && <span className="etiqueta">{nomeFamilia}</span>}
            {detalhes.length > 0 && <span>{detalhes.join(" · ")}</span>}
          </div>
        )}
      </div>
      {reservado ? (
        <span className="selo-reservado" title="Vaga guardada para alguém que ainda não sabemos quem é">
          Vaga reservada
        </span>
      ) : (
        <BotaoPresenca id={c.id} presenca={c.presenca} />
      )}
      <Link href={href} className="botao-icone" aria-label={`Editar ${c.nome}`} title="Editar">
        <Icone nome="editar" tamanho={18} />
      </Link>
    </li>
  );
}

/** Lista simples de convidados (usada na tela da família). */
export function ListaConvidados({
  convidados,
  voltarPara,
}: {
  convidados: Convidado[];
  voltarPara?: string;
}) {
  if (convidados.length === 0) return <p className="vazio">Nenhum convidado encontrado.</p>;
  return (
    <ul className="lista-convidados cartao">
      {convidados.map((c) => (
        <LinhaConvidado key={c.id} convidado={c} voltarPara={voltarPara} />
      ))}
    </ul>
  );
}
