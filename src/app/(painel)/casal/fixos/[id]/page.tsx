import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoExcluir } from "@/componentes/BotaoExcluir";
import { Icone } from "@/componentes/Icone";
import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarCategorias, listarContasFixas } from "@/modulos/casal";
import { excluirFixoAcao } from "../../acoes";
import { FormularioFixo } from "../../Formularios";

export const metadata = { title: "Conta fixa · Casamento S&P" };

export default async function PaginaFixo({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const { id } = await params;
  const planilha = obterPlanilha();
  const [fixos, categorias] = await Promise.all([listarContasFixas(planilha), listarCategorias(planilha)]);
  const fixo = fixos.find((f) => f.id === id);
  if (!fixo) notFound();
  return (
    <>
      <Link href="/casal/fixos" className="voltar">
        <Icone nome="voltar" tamanho={18} /> Contas fixas
      </Link>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Conta fixa</p>
          <h1>{fixo.descricao}</h1>
          <p className="texto-suave">Para parar de repetir a partir de um mês, preencha o “Até” em vez de excluir.</p>
        </div>
      </header>
      <FormularioFixo categorias={categorias} fixo={fixo} mesAtual={hojeIso().slice(0, 7)} />
      <div className="acoes zona-perigo">
        <BotaoExcluir
          acao={excluirFixoAcao}
          id={fixo.id}
          pergunta={`Excluir a conta fixa ${fixo.descricao}? Os lançamentos já confirmados continuam.`}
          rotulo="Excluir conta fixa"
        />
      </div>
    </>
  );
}
