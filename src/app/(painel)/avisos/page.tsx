import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarAtividades, nomeDaPessoa, type Atividade } from "@/modulos/atividades";
import { PainelNotificacoes } from "./PainelNotificacoes";

export const metadata = { title: "Avisos · Casamento S&P" };

const FUSO = "America/Sao_Paulo";

function dia(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "long" }).format(new Date(iso));
}

function hora(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

function rotuloDoDia(iso: string, agora: Date): string {
  const d = dia(iso);
  if (d === dia(agora.toISOString())) return "Hoje";
  if (d === dia(new Date(agora.getTime() - 86_400_000).toISOString())) return "Ontem";
  return d;
}

export default async function PaginaAvisos() {
  const email = await exigirUsuario();
  const atividades = await listarAtividades(obterPlanilha(), 80);
  const agora = new Date();

  const porDia = new Map<string, Atividade[]>();
  for (const a of atividades) {
    const chave = rotuloDoDia(a.quando, agora);
    porDia.set(chave, [...(porDia.get(chave) ?? []), a]);
  }

  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">O que mudou no app</p>
          <h1>Avisos</h1>
        </div>
      </header>

      <PainelNotificacoes />

      {atividades.length === 0 ? (
        <p className="vazio">Nada por aqui ainda. Cada mudança feita no app aparece nesta lista.</p>
      ) : (
        [...porDia.entries()].map(([rotulo, doDia]) => (
          <section key={rotulo}>
            <h2 className="titulo-grupo">{rotulo}</h2>
            <ul className="lista-avisos cartao">
              {doDia.map((a) => {
                const voce = a.autor.toLowerCase() === email.toLowerCase();
                return (
                  <li key={a.id}>
                    <Link href={a.link} className="aviso">
                      <span className={`avatar ${voce ? "avatar-voce" : ""}`} aria-hidden="true">
                        {nomeDaPessoa(a.autor).charAt(0)}
                      </span>
                      <span className="aviso-texto">
                        <strong>{voce ? "Você" : nomeDaPessoa(a.autor)}</strong> {a.mensagem}
                        <small>{hora(a.quando)}</small>
                      </span>
                      <Icone nome="seta" tamanho={16} className="aviso-seta" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
