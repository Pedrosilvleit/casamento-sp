import Link from "next/link";
import { notFound } from "next/navigation";
import { Formulario } from "@/componentes/Formulario";
import { Icone } from "@/componentes/Icone";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarCategorias } from "@/modulos/casal";
import { excluirCategoriaAcao } from "../../acoes";
import { FormularioCategoria } from "../../Formularios";

export const metadata = { title: "Categoria · Casamento S&P" };

export default async function PaginaCategoria({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const { id } = await params;
  const categoria = (await listarCategorias(obterPlanilha())).find((c) => c.id === id);
  if (!categoria) notFound();
  return (
    <>
      <Link href="/casal/categorias" className="voltar">
        <Icone nome="voltar" tamanho={18} /> Categorias e diário
      </Link>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Categoria</p>
          <h1>{categoria.nome}</h1>
        </div>
      </header>
      <FormularioCategoria categoria={categoria} />
      <div className="acoes zona-perigo">
        <Formulario acao={excluirCategoriaAcao} rotuloBotao="Excluir categoria" className="formulario-excluir">
          <input type="hidden" name="id" value={categoria.id} />
        </Formulario>
      </div>
    </>
  );
}
