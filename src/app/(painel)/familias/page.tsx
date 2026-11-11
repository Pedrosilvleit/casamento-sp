import Link from "next/link";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarConvidados } from "@/modulos/convidados";
import { listarFamilias, resumirFamilia, ROTULO_LADO } from "@/modulos/familias";

export const metadata = { title: "Famílias · Casamento S&P" };

export default async function PaginaFamilias() {
  await exigirUsuario();
  const planilha = obterPlanilha();
  const [familias, convidados] = await Promise.all([
    listarFamilias(planilha),
    listarConvidados(planilha),
  ]);
  const semFamilia = convidados.filter((c) => !c.familiaId).length;

  return (
    <>
      <div className="titulo-secao">
        <h1>Famílias</h1>
        <Link href="/familias/nova" className="botao">
          + Nova família
        </Link>
      </div>

      {semFamilia > 0 && (
        <p className="texto-suave">
          {semFamilia} convidado(s) ainda sem família ·{" "}
          <Link href="/convidados">ver na lista de convidados</Link>
        </p>
      )}

      {familias.length === 0 ? (
        <p className="vazio">Nenhuma família cadastrada ainda.</p>
      ) : (
        <ul className="lista">
          {familias.map((familia) => {
            const r = resumirFamilia(familia, convidados);
            return (
              <li key={familia.id} className="item">
                <div className="item-principal">
                  <Link href={`/familias/${familia.id}`}>{familia.nome}</Link>
                  <div className="item-detalhe">
                    <span className="etiqueta">{ROTULO_LADO[familia.lado]}</span>
                    <span>
                      {r.membros.length} pessoa(s) · {r.confirmados} confirmado(s)
                      {r.pendentes > 0 && ` · ${r.pendentes} pendente(s)`}
                      {r.naoVao > 0 && ` · ${r.naoVao} não vai(ão)`}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
