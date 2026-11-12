import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { ListaFlip } from "@/componentes/ListaFlip";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarBlocos } from "@/modulos/cortejo";
import { moverParAcao } from "./acoes";
import { Flap } from "../Flap";
import { FormularioPar } from "./FormularioPar";

export const metadata = { title: "Cortejo · Casamento S&P" };

function Seta({ id, direcao, desabilitada }: { id: string; direcao: "cima" | "baixo"; desabilitada: boolean }) {
  return (
    <form action={moverParAcao}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="direcao" value={direcao} />
      <button
        type="submit"
        className="secundario seta"
        disabled={desabilitada}
        aria-label={direcao === "cima" ? "Mover para cima" : "Mover para baixo"}
      >
        <Icone nome={direcao === "cima" ? "setaCima" : "setaBaixo"} tamanho={17} />
      </button>
    </form>
  );
}

export default async function PaginaCortejo() {
  await exigirUsuario();
  const blocos = await listarBlocos(obterPlanilha());
  let posicao = 0;

  return (
    <>
      <h1>Cortejo</h1>
      {blocos.length === 0 && <p className="vazio">O cortejo ainda está vazio.</p>}

      {blocos.map((bloco) => (
        <section key={bloco.nome}>
          <h2>{bloco.nome}</h2>
          <ListaFlip className="lista lista-cortejo">
            {bloco.pares.map((par, i) => {
              posicao += 1;
              return (
                <li key={par.id} className="item" data-flip={par.id}>
                  <span className="cortejo-posicao">
                    <Flap valor={String(posicao)} />
                  </span>
                  <div className="item-principal">
                    <Link href={`/cortejo/${par.id}`}>
                      {par.pessoa1}
                      {par.pessoa2 && <> &amp; {par.pessoa2}</>}
                    </Link>
                    {par.observacao && <div className="item-detalhe">{par.observacao}</div>}
                  </div>
                  <Seta id={par.id} direcao="cima" desabilitada={i === 0} />
                  <Seta id={par.id} direcao="baixo" desabilitada={i === bloco.pares.length - 1} />
                </li>
              );
            })}
          </ListaFlip>
        </section>
      ))}

      <h2>Adicionar ao cortejo</h2>
      <FormularioPar blocos={blocos.map((b) => b.nome)} />
    </>
  );
}
