import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoExcluir } from "@/componentes/BotaoExcluir";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarBlocos } from "@/modulos/cortejo";
import { excluirParAcao } from "../acoes";
import { FormularioPar } from "../FormularioPar";

export const metadata = { title: "Editar par · Casamento S&P" };

export default async function PaginaPar({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const { id } = await params;
  const blocos = await listarBlocos(obterPlanilha());
  const par = blocos.flatMap((b) => b.pares).find((p) => p.id === id);
  if (!par) notFound();
  const nome = par.pessoa2 ? `${par.pessoa1} & ${par.pessoa2}` : par.pessoa1;

  return (
    <>
      <p>
        <Link href="/cortejo">← Cortejo</Link>
      </p>
      <h1>{nome}</h1>
      <FormularioPar par={par} blocos={blocos.map((b) => b.nome)} />
      <div className="acoes">
        <BotaoExcluir
          acao={excluirParAcao}
          id={par.id}
          pergunta={`Tirar ${nome} do cortejo?`}
          rotulo="Excluir do cortejo"
        />
      </div>
    </>
  );
}
