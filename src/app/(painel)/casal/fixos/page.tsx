import Link from "next/link";
import { Icone } from "@/componentes/Icone";
import { formatarReais, hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { listarCategorias, listarContasFixas, type ContaFixa } from "@/modulos/casal";
import { mesCurto } from "../componentes";
import { FormularioFixo } from "../Formularios";

export const metadata = { title: "Contas fixas · Casamento S&P" };

function Lista({ titulo, fixos, nomes, mesHoje }: { titulo: string; fixos: ContaFixa[]; nomes: Map<string, string>; mesHoje: string }) {
  if (fixos.length === 0) return null;
  const total = fixos.filter((f) => f.inicio <= mesHoje && (!f.fim || f.fim >= mesHoje)).reduce((t, f) => t + f.valor, 0);
  return (
    <>
      <div className="titulo-grupo-linha">
        <h2 className="titulo-grupo">
          {titulo} <span>{fixos.length}</span>
        </h2>
        <span className="texto-suave">{formatarReais(total)} por mês</span>
      </div>
      <ul className="lista-pagamentos cartao">
        {fixos.map((f) => {
          const acabou = f.fim && f.fim < mesHoje;
          return (
            <li key={f.id}>
              <Link href={`/casal/fixos/${f.id}`} className={`pagamento-linha${acabou ? " linha-apagada" : ""}`}>
                <span className="dia-fixo">
                  <small>dia</small>
                  <strong>{f.dia}</strong>
                </span>
                <span className="pagamento-data">
                  <strong>{f.descricao}</strong>
                  <small>
                    {nomes.get(f.categoriaId)} · desde {mesCurto(f.inicio)}
                    {f.fim ? ` até ${mesCurto(f.fim)}` : ""}
                    {acabou ? " (encerrada)" : ""}
                  </small>
                </span>
                <span className={f.tipo === "entrada" ? "texto-pago" : "texto-falta"}>
                  {f.tipo === "entrada" ? "+" : "−"} {formatarReais(f.valor)}
                </span>
                <Icone nome="editar" tamanho={16} className="pagamento-editar" />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default async function PaginaFixos() {
  await exigirUsuario();
  const planilha = obterPlanilha();
  const [fixos, categorias] = await Promise.all([listarContasFixas(planilha), listarCategorias(planilha)]);
  const nomes = new Map(categorias.map((c) => [c.id, c.nome]));
  const mesHoje = hojeIso().slice(0, 7);

  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Lançamentos Casal</p>
          <h1>Contas fixas</h1>
          <p className="texto-suave">
            O que se repete todo mês no mesmo dia (salário, aluguel, internet…). Entram sozinhas na projeção; quando o
            dia passa, aparecem no Dia a dia para confirmar.
          </p>
        </div>
      </header>

      <details className="editar-recolhido" open={fixos.length === 0}>
        <summary>
          <Icone nome="mais" tamanho={16} /> Nova conta fixa
        </summary>
        <FormularioFixo categorias={categorias} mesAtual={mesHoje} />
      </details>

      {fixos.length === 0 ? (
        <p className="vazio">Nenhuma conta fixa ainda. Comece pelo salário e pelas contas da casa.</p>
      ) : (
        <>
          <Lista titulo="Entradas" fixos={fixos.filter((f) => f.tipo === "entrada")} nomes={nomes} mesHoje={mesHoje} />
          <Lista titulo="Saídas" fixos={fixos.filter((f) => f.tipo === "saida")} nomes={nomes} mesHoje={mesHoje} />
        </>
      )}
    </>
  );
}
