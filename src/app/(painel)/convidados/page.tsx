import Link from "next/link";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import {
  CAPACIDADE_CONTRATADA,
  calcularTotais,
  filtrarConvidados,
  listarConvidados,
  type Presenca,
  type Tipo,
} from "@/modulos/convidados";
import { listarFamilias } from "@/modulos/familias";
import { ListaConvidados } from "./ListaConvidados";

export const metadata = { title: "Convidados · Casamento S&P" };

type Parametros = Promise<Record<string, string | string[] | undefined>>;

function um(valor: string | string[] | undefined): string {
  return Array.isArray(valor) ? (valor[0] ?? "") : (valor ?? "");
}

export default async function PaginaConvidados({ searchParams }: { searchParams: Parametros }) {
  await exigirUsuario();
  const parametros = await searchParams;
  const filtros = {
    busca: um(parametros.busca),
    presenca: um(parametros.presenca) as Presenca | "",
    tipo: um(parametros.tipo) as Tipo | "",
    familiaId: um(parametros.familia),
  };

  const planilha = obterPlanilha();
  const [convidados, familias] = await Promise.all([
    listarConvidados(planilha),
    listarFamilias(planilha),
  ]);
  const totais = calcularTotais(convidados);
  const filtrados = filtrarConvidados(convidados, filtros);
  const nomesFamilias = Object.fromEntries(familias.map((f) => [f.id, f.nome]));
  const temFiltro = Object.values(filtros).some(Boolean);

  return (
    <>
      <div className="titulo-secao">
        <h1>Convidados</h1>
        <Link href="/convidados/novo" className="botao">
          + Adicionar
        </Link>
      </div>

      {totais.capacidadeExcedida && (
        <p className="alerta">
          ⚠️ Os pagantes ({totais.pagantesOcupandoVaga}) passaram dos {CAPACIDADE_CONTRATADA}{" "}
          contratados com o buffet.
        </p>
      )}

      <div className="numeros">
        <div className="numero">
          <strong>{totais.confirmados}</strong>
          <span>confirmados</span>
        </div>
        <div className="numero">
          <strong>{totais.pendentes}</strong>
          <span>pendentes</span>
        </div>
        <div className="numero">
          <strong>{totais.naoVao}</strong>
          <span>não vão</span>
        </div>
        <div className="numero">
          <strong>{totais.vagasRestantes}</strong>
          <span>vagas de {CAPACIDADE_CONTRATADA}</span>
        </div>
        <div className="numero">
          <strong>{totais.adultos}</strong>
          <span>adultos</span>
        </div>
        <div className="numero">
          <strong>{totais.criancas}</strong>
          <span>crianças</span>
        </div>
        <div className="numero">
          <strong>{totais.pagantes}</strong>
          <span>pagantes</span>
        </div>
        <div className="numero">
          <strong>{totais.naoPagantes}</strong>
          <span>não pagantes</span>
        </div>
      </div>

      <form className="filtros" method="get">
        <input name="busca" placeholder="Buscar por nome" defaultValue={filtros.busca} type="search" />
        <select name="presenca" defaultValue={filtros.presenca} aria-label="Presença">
          <option value="">Toda presença</option>
          <option value="pendente">Pendentes</option>
          <option value="confirmado">Confirmados</option>
          <option value="nao_vai">Não vão</option>
        </select>
        <select name="tipo" defaultValue={filtros.tipo} aria-label="Tipo">
          <option value="">Adultos e crianças</option>
          <option value="adulto">Adultos</option>
          <option value="crianca">Crianças</option>
        </select>
        <select name="familia" defaultValue={filtros.familiaId} aria-label="Família">
          <option value="">Todas as famílias</option>
          <option value="sem">Sem família</option>
          {familias.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
        <button type="submit" className="secundario">
          Filtrar
        </button>
      </form>

      <p className="texto-suave">
        {temFiltro ? (
          <>
            {filtrados.length} de {convidados.length} convidados ·{" "}
            <Link href="/convidados">limpar filtros</Link>
          </>
        ) : (
          <>{convidados.length} convidados</>
        )}
      </p>

      <ListaConvidados convidados={filtrados} nomesFamilias={nomesFamilias} />
    </>
  );
}
