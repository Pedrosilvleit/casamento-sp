import { normalizarTexto } from "@/lib/formato";
import type { AcessoPlanilha, DefinicaoAba, Registro } from "@/lib/planilha/tipos";

export const ABA_CONVIDADOS: DefinicaoAba = {
  nome: "Convidados",
  colunas: [
    "id",
    "nome",
    "tipo",
    "ate_10_anos",
    "familia_id",
    "presenca",
    "data_resposta",
    "observacao",
  ],
};

/** Capacidade contratada com o buffet: conta só os pagantes. */
export const CAPACIDADE_CONTRATADA = 200;

export type Tipo = "adulto" | "crianca";
export type Presenca = "pendente" | "confirmado" | "nao_vai";

export const ROTULO_PRESENCA: Record<Presenca, string> = {
  pendente: "Pendente",
  confirmado: "Confirmado",
  nao_vai: "Não vai",
};

export const ROTULO_TIPO: Record<Tipo, string> = { adulto: "Adulto", crianca: "Criança" };

export interface Convidado {
  id: string;
  nome: string;
  tipo: Tipo;
  /** Criança até 10 anos: não paga e não conta para a capacidade. */
  ate10Anos: boolean;
  familiaId: string;
  presenca: Presenca;
  /** Data ISO da resposta; vazia enquanto pendente. */
  dataResposta: string;
  observacao: string;
}

export type DadosConvidado = Pick<Convidado, "nome" | "tipo" | "ate10Anos" | "familiaId" | "observacao">;

// ---------- conversão planilha ⇄ convidado ----------

export function deRegistro(r: Registro): Convidado {
  return {
    id: r.id,
    nome: r.nome.trim(),
    tipo: r.tipo === "crianca" ? "crianca" : "adulto",
    ate10Anos: r.tipo === "crianca" && r.ate_10_anos === "sim",
    familiaId: r.familia_id,
    presenca: r.presenca === "confirmado" || r.presenca === "nao_vai" ? r.presenca : "pendente",
    dataResposta: r.data_resposta,
    observacao: r.observacao,
  };
}

function paraDados(d: DadosConvidado): Record<string, string> {
  return {
    nome: d.nome,
    tipo: d.tipo,
    ate_10_anos: d.tipo === "crianca" && d.ate10Anos ? "sim" : "nao",
    familia_id: d.familiaId,
    observacao: d.observacao,
  };
}

// ---------- regras puras ----------

/** Valida e limpa os dados do formulário. Lança erro com mensagem para o usuário. */
export function validarConvidado(d: DadosConvidado): DadosConvidado {
  const nome = d.nome.replace(/\s+/g, " ").trim();
  if (!nome) throw new Error("Informe o nome do convidado.");
  if (d.tipo !== "adulto" && d.tipo !== "crianca") throw new Error("Tipo inválido.");
  return {
    nome,
    tipo: d.tipo,
    ate10Anos: d.tipo === "crianca" && d.ate10Anos,
    familiaId: d.familiaId.trim(),
    observacao: d.observacao.trim(),
  };
}

/** Ciclo do toque na presença: pendente → confirmado → não vai → pendente. */
export function proximaPresenca(atual: Presenca): Presenca {
  return atual === "pendente" ? "confirmado" : atual === "confirmado" ? "nao_vai" : "pendente";
}

/** Pagante: adulto, ou criança acima de 10 anos. */
export function ehPagante(c: Convidado): boolean {
  return !(c.tipo === "crianca" && c.ate10Anos);
}

export interface Filtros {
  busca?: string;
  presenca?: Presenca | "";
  tipo?: Tipo | "";
  familiaId?: string;
}

/** Filtra e ordena por nome. Valor especial de família "sem" = convidados sem família. */
export function filtrarConvidados(lista: Convidado[], filtros: Filtros): Convidado[] {
  const busca = normalizarTexto(filtros.busca ?? "");
  return lista
    .filter((c) => !busca || normalizarTexto(c.nome).includes(busca))
    .filter((c) => !filtros.presenca || c.presenca === filtros.presenca)
    .filter((c) => !filtros.tipo || c.tipo === filtros.tipo)
    .filter((c) => {
      if (!filtros.familiaId) return true;
      if (filtros.familiaId === "sem") return !c.familiaId;
      return c.familiaId === filtros.familiaId;
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export interface Totais {
  total: number;
  adultos: number;
  criancas: number;
  pagantes: number;
  naoPagantes: number;
  confirmados: number;
  pendentes: number;
  naoVao: number;
  /** Pagantes que ainda ocupam vaga (todos menos os que não vão). */
  pagantesOcupandoVaga: number;
  vagasRestantes: number;
  capacidadeExcedida: boolean;
}

export function calcularTotais(lista: Convidado[], capacidade = CAPACIDADE_CONTRATADA): Totais {
  const conta = (f: (c: Convidado) => boolean) => lista.filter(f).length;
  const pagantesOcupandoVaga = conta((c) => ehPagante(c) && c.presenca !== "nao_vai");
  return {
    total: lista.length,
    adultos: conta((c) => c.tipo === "adulto"),
    criancas: conta((c) => c.tipo === "crianca"),
    pagantes: conta(ehPagante),
    naoPagantes: conta((c) => !ehPagante(c)),
    confirmados: conta((c) => c.presenca === "confirmado"),
    pendentes: conta((c) => c.presenca === "pendente"),
    naoVao: conta((c) => c.presenca === "nao_vai"),
    pagantesOcupandoVaga,
    vagasRestantes: capacidade - pagantesOcupandoVaga,
    capacidadeExcedida: pagantesOcupandoVaga > capacidade,
  };
}

// ---------- operações na planilha ----------

export async function listarConvidados(planilha: AcessoPlanilha): Promise<Convidado[]> {
  return (await planilha.listar(ABA_CONVIDADOS)).map(deRegistro);
}

export async function buscarConvidado(planilha: AcessoPlanilha, id: string): Promise<Convidado | null> {
  return (await listarConvidados(planilha)).find((c) => c.id === id) ?? null;
}

export async function adicionarConvidado(
  planilha: AcessoPlanilha,
  dados: DadosConvidado,
): Promise<Convidado> {
  const limpo = validarConvidado(dados);
  const registro = await planilha.adicionar(ABA_CONVIDADOS, {
    ...paraDados(limpo),
    presenca: "pendente",
    data_resposta: "",
  });
  return deRegistro(registro);
}

export async function editarConvidado(
  planilha: AcessoPlanilha,
  id: string,
  dados: DadosConvidado,
): Promise<Convidado> {
  const limpo = validarConvidado(dados);
  return deRegistro(await planilha.atualizar(ABA_CONVIDADOS, id, paraDados(limpo)));
}

export async function excluirConvidado(planilha: AcessoPlanilha, id: string): Promise<void> {
  await planilha.excluir(ABA_CONVIDADOS, id);
}

/** Define a presença; registra a data da resposta (hoje) ou limpa quando volta a pendente. */
export async function definirPresenca(
  planilha: AcessoPlanilha,
  id: string,
  presenca: Presenca,
  hoje: string,
): Promise<Convidado> {
  return deRegistro(
    await planilha.atualizar(ABA_CONVIDADOS, id, {
      presenca,
      data_resposta: presenca === "pendente" ? "" : hoje,
    }),
  );
}

/** O toque na presença: avança no ciclo a partir do valor atual na planilha. */
export async function alternarPresenca(
  planilha: AcessoPlanilha,
  id: string,
  hoje: string,
): Promise<Convidado> {
  const atual = await buscarConvidado(planilha, id);
  if (!atual) throw new Error("Convidado não encontrado.");
  return definirPresenca(planilha, id, proximaPresenca(atual.presenca), hoje);
}
