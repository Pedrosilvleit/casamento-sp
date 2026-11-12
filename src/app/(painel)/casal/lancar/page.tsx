import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarCategorias, listarContasFixas } from "@/modulos/casal";
import { FormularioLancamento } from "../Formularios";

export const metadata = { title: "Lançar · Casamento S&P" };

export default async function PaginaLancar({
  searchParams,
}: {
  searchParams: Promise<{ data?: string; fixo?: string; tipo?: string }>;
}) {
  await exigirUsuario();
  const { data, fixo: fixoId, tipo } = await searchParams;
  const planilha = obterPlanilha();
  const [categorias, fixos] = await Promise.all([listarCategorias(planilha), listarContasFixas(planilha)]);
  const fixo = fixos.find((f) => f.id === fixoId);
  const dataValida = data && /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : undefined;

  return (
    <>
      <Link href="/casal" className="voltar">
        <Icone nome="voltar" tamanho={18} /> Dia a dia
      </Link>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Lançamentos Casal</p>
          <h1>{fixo ? `Confirmar ${fixo.descricao}` : "Lançar"}</h1>
        </div>
      </header>
      {categorias.length === 0 ? (
        <p className="vazio">
          Crie as categorias primeiro em <Link href="/casal/categorias">Categorias e diário</Link>.
        </p>
      ) : (
        <FormularioLancamento
          categorias={categorias}
          hoje={hojeIso()}
          inicial={{
            tipo: fixo?.tipo ?? (tipo === "entrada" ? "entrada" : undefined),
            data: dataValida,
            valor: fixo?.valor,
            categoriaId: fixo?.categoriaId,
            descricao: fixo?.descricao,
            fixoId: fixo?.id,
          }}
        />
      )}
      <p className="texto-suave dica-lancar">
        Gastos do dia a dia (comida, gasolina, passeio…) vão nas categorias do diário: o que não for gasto num dia
        fica disponível para os próximos dias do mês.
      </p>
    </>
  );
}
