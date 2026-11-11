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
    // colunas novas entram sempre no fim (abas antigas recebem o cabeçalho completo sozinhas)
    "fornecedor",
  ],
};

/** Capacidade contratada com o buffet: conta só os pagantes. */
export const CAPACIDADE_CONTRATADA = 200;

/**
 * Margem extra de convites além do contrato, porque nem todo convidado vai: de 10% a 15%.
 * O máximo (15%) é um limite duro; passar da capacidade pede confirmação.
 */
export const MARGEM_EXTRA_MINIMA = 0.1;
export const MARGEM_EXTRA_MAXIMA = 0.15;

/** Maior número de pagantes aceito: capacidade + 15%, arredondado para cima (200 → 230). */
export function limiteMaximo(capacidade = CAPACIDADE_CONTRATADA): number {
  // toFixed tira o resíduo de ponto flutuante (200 * 1.15 = 229.99999999999997).
  return Math.ceil(Number((capacidade * (1 + MARGEM_EXTRA_MAXIMA)).toFixed(6)));
}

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
  /** Criança = até 10 anos (não paga). Quem tem mais de 10 anos é adulto (paga). */
  tipo: Tipo;
  /** Sempre igual a `tipo === "crianca"`; mantido porque a planilha tem a coluna `ate_10_anos`. */
  ate10Anos: boolean;
  familiaId: string;
  presenca: Presenca;
  /** Data ISO da resposta; vazia enquanto pendente. */
  dataResposta: string;
  observacao: string;
  /** Vaga de fornecedor (fotógrafo, cerimonialista…). Conta como convidado normal. Ausente = não. */
  fornecedor?: boolean;
}

export type DadosConvidado = Pick<
  Convidado,
  "nome" | "tipo" | "ate10Anos" | "familiaId" | "observacao" | "fornecedor"
> & {
  /** Vaga reservada: o nome é ignorado e vira "RESERVADO". Só vale ao adicionar. */
  reservado?: boolean;
};

/**
 * Nome das vagas reservadas: pessoas que ainda não sabemos quem são (esperando o ok
 * dos pais), mas que já ocupam lugar na lista. Uma vaga é reservada quando tem esse nome.
 */
export const NOME_RESERVADO = "RESERVADO";

export function ehReservado(c: Pick<Convidado, "nome">): boolean {
  return normalizarTexto(c.nome) === normalizarTexto(NOME_RESERVADO);
}

// ---------- conversão planilha ⇄ convidado ----------

export function deRegistro(r: Registro): Convidado {
  // Linhas antigas com "criança que paga" (ate_10_anos = nao) passam a contar como adulto.
  const crianca = r.tipo === "crianca" && r.ate_10_anos !== "nao";
  return {
    id: r.id,
    nome: r.nome.trim(),
    tipo: crianca ? "crianca" : "adulto",
    ate10Anos: crianca,
    familiaId: r.familia_id,
    presenca: r.presenca === "confirmado" || r.presenca === "nao_vai" ? r.presenca : "pendente",
    dataResposta: r.data_resposta,
    observacao: r.observacao,
    fornecedor: r.fornecedor === "sim",
  };
}

function paraDados(d: DadosConvidado): Record<string, string> {
  return {
    nome: d.nome,
    tipo: d.tipo,
    ate_10_anos: d.tipo === "crianca" ? "sim" : "nao",
    familia_id: d.familiaId,
    observacao: d.observacao,
    fornecedor: d.fornecedor ? "sim" : "nao",
  };
}

// ---------- regras puras ----------

/** Valida e limpa os dados do formulário. Lança erro com mensagem para o usuário. */
export function validarConvidado(d: DadosConvidado): DadosConvidado {
  const nome = d.reservado ? NOME_RESERVADO : d.nome.replace(/\s+/g, " ").trim();
  if (!nome) throw new Error("Informe o nome do convidado.");
  if (!d.reservado && ehReservado({ nome })) {
    throw new Error(`O nome “${NOME_RESERVADO}” é só para vagas reservadas: marque a opção “Vaga reservada”.`);
  }
  if (d.tipo !== "adulto" && d.tipo !== "crianca") throw new Error("Tipo inválido.");
  return {
    reservado: Boolean(d.reservado),
    nome,
    tipo: d.tipo,
    ate10Anos: d.tipo === "crianca",
    familiaId: d.familiaId.trim(),
    observacao: d.observacao.trim(),
    fornecedor: Boolean(d.fornecedor),
  };
}

/** Ciclo do toque na presença: pendente → confirmado → não vai → pendente. */
export function proximaPresenca(atual: Presenca): Presenca {
  return atual === "pendente" ? "confirmado" : atual === "confirmado" ? "nao_vai" : "pendente";
}

/** Pagante: todo adulto (mais de 10 anos). Criança (até 10 anos) não paga. */
export function ehPagante(c: Convidado): boolean {
  return c.tipo === "adulto";
}

export interface Filtros {
  busca?: string;
  presenca?: Presenca | "";
  tipo?: Tipo | "";
  familiaId?: string;
}

/**
 * Filtra e ordena por nome. Valor especial de família "sem" = convidados sem família.
 * Com `nomesFamilias`, a busca também encontra pelo nome da família (traz a família toda).
 */
export function filtrarConvidados(
  lista: Convidado[],
  filtros: Filtros,
  nomesFamilias: Record<string, string> = {},
): Convidado[] {
  const busca = normalizarTexto(filtros.busca ?? "");
  const encontra = (c: Convidado) =>
    normalizarTexto(c.nome).includes(busca) ||
    (!!c.familiaId && normalizarTexto(nomesFamilias[c.familiaId] ?? "").includes(busca));
  return lista
    .filter((c) => !busca || encontra(c))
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
  /** Divisão dos pagantes que ocupam vaga: já confirmados e ainda sem resposta. */
  pagantesConfirmados: number;
  pagantesPendentes: number;
  /** Vagas "RESERVADO" na lista (já contam nos totais acima). */
  reservados: number;
  /** Vagas de fornecedores na lista (já contam nos totais acima). */
  fornecedores: number;
  vagasRestantes: number;
  capacidadeExcedida: boolean;
  /** Teto com a margem extra (200 + 15% = 230). */
  limiteMaximo: number;
  /** Vagas extras permitidas (30), quantas já foram usadas e quantas ainda sobram. */
  extrasPermitidos: number;
  extrasUsados: number;
  extrasDisponiveis: number;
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
    pagantesConfirmados: conta((c) => ehPagante(c) && c.presenca === "confirmado"),
    pagantesPendentes: conta((c) => ehPagante(c) && c.presenca === "pendente"),
    reservados: conta(ehReservado),
    fornecedores: conta((c) => Boolean(c.fornecedor)),
    vagasRestantes: capacidade - pagantesOcupandoVaga,
    capacidadeExcedida: pagantesOcupandoVaga > capacidade,
    ...calcularExtras(pagantesOcupandoVaga, capacidade),
  };
}

function calcularExtras(ocupadas: number, capacidade: number) {
  const limite = limiteMaximo(capacidade);
  const extrasPermitidos = limite - capacidade;
  const extrasUsados = Math.max(0, ocupadas - capacidade);
  return {
    limiteMaximo: limite,
    extrasPermitidos,
    extrasUsados,
    extrasDisponiveis: Math.max(0, extrasPermitidos - extrasUsados),
  };
}

/** Situação da vaga ao salvar um convidado. */
export type SituacaoVaga =
  /** Cabe na capacidade (ou não ocupa vaga nova: criança, "não vai", ou já ocupava). */
  | { tipo: "livre" }
  /** Passa da capacidade, mas cabe na margem extra: precisa de confirmação. */
  | { tipo: "extra"; ocupadas: number; capacidade: number; limite: number }
  /** Passaria do limite máximo (capacidade + 15%): não pode. */
  | { tipo: "lotado"; limite: number };

/**
 * Diz se salvar este convidado cabe nas vagas. `idEditado` é o convidado sendo editado:
 * ele só passa a ocupar uma vaga nova se antes não ocupava (ex.: criança virando adulto).
 */
export function verificarVaga(
  lista: Convidado[],
  dados: Pick<Convidado, "tipo">,
  idEditado?: string,
  capacidade = CAPACIDADE_CONTRATADA,
): SituacaoVaga {
  const ocupaVaga = (c: Pick<Convidado, "tipo" | "presenca">) =>
    c.tipo === "adulto" && c.presenca !== "nao_vai";
  const atual = idEditado ? lista.find((c) => c.id === idEditado) : undefined;
  const depois = { tipo: dados.tipo, presenca: atual?.presenca ?? ("pendente" as const) };
  if (!ocupaVaga(depois) || (atual && ocupaVaga(atual))) return { tipo: "livre" };

  const ocupadas = lista.filter(ocupaVaga).length;
  const limite = limiteMaximo(capacidade);
  if (ocupadas + 1 > limite) return { tipo: "lotado", limite };
  if (ocupadas + 1 > capacidade) return { tipo: "extra", ocupadas, capacidade, limite };
  return { tipo: "livre" };
}

/** Lançado quando é preciso confirmar o uso da margem extra antes de salvar. */
export class PrecisaConfirmarExtra extends Error {
  constructor(public situacao: Extract<SituacaoVaga, { tipo: "extra" }>) {
    super(
      `Já tem cadastrado na lista ${situacao.ocupadas} convidados pagantes ` +
        `(o contrato é de ${situacao.capacidade}). Você vai estar usando uma quantidade extra ` +
        `de 10% a 15% (no máximo ${situacao.limite}). Tem certeza?`,
    );
  }
}

/** Opções ao salvar: `confirmarExtra` = a pessoa já disse "sim" para usar a margem extra. */
export interface OpcoesSalvar {
  confirmarExtra?: boolean;
}

/**
 * Confere a vaga antes de gravar: lança erro se passar do limite máximo, ou
 * `PrecisaConfirmarExtra` se passar da capacidade sem a confirmação.
 */
export async function conferirVaga(
  planilha: AcessoPlanilha,
  dados: DadosConvidado,
  opcoes: OpcoesSalvar,
  idEditado?: string,
): Promise<void> {
  const situacao = verificarVaga(await listarConvidados(planilha), dados, idEditado);
  if (situacao.tipo === "lotado") {
    throw new Error(
      `A lista chegou ao limite de ${situacao.limite} pagantes (contrato + 15%). ` +
        "Para incluir mais um adulto, marque alguém como “não vai”.",
    );
  }
  if (situacao.tipo === "extra" && !opcoes.confirmarExtra) throw new PrecisaConfirmarExtra(situacao);
}

export interface GrupoFamilia {
  familiaId: string;
  nome: string;
  membros: Convidado[];
}

export interface ListaAgrupada {
  /** Famílias com pelo menos um convidado, em ordem de nome; membros em ordem de nome. */
  familias: GrupoFamilia[];
  /** Convidados sem família (ou com uma família que não existe mais), em ordem de nome. */
  semFamilia: Convidado[];
}

/** Agrupa a lista por família, para mostrar cada família como uma linha que se abre. */
export function agruparPorFamilia(
  lista: Convidado[],
  familias: { id: string; nome: string }[],
): ListaAgrupada {
  const porNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, "pt-BR");
  const grupos = new Map(familias.map((f) => [f.id, { familiaId: f.id, nome: f.nome, membros: [] as Convidado[] }]));
  const semFamilia: Convidado[] = [];
  for (const c of lista) {
    const grupo = c.familiaId ? grupos.get(c.familiaId) : undefined;
    if (grupo) grupo.membros.push(c);
    else semFamilia.push(c);
  }
  return {
    familias: [...grupos.values()]
      .filter((g) => g.membros.length > 0)
      .map((g) => ({ ...g, membros: g.membros.sort(porNome) }))
      .sort(porNome),
    semFamilia: semFamilia.sort(porNome),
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
  opcoes: OpcoesSalvar = {},
): Promise<Convidado> {
  const limpo = validarConvidado(dados);
  await conferirVaga(planilha, limpo, opcoes);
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
  opcoes: OpcoesSalvar = {},
): Promise<Convidado> {
  const atual = await buscarConvidado(planilha, id);
  if (!atual) throw new Error("Convidado não encontrado.");
  // Vaga reservada: só a observação pode mudar.
  if (ehReservado(atual)) {
    return deRegistro(
      await planilha.atualizar(ABA_CONVIDADOS, id, { observacao: dados.observacao.trim() }),
    );
  }
  if (dados.reservado) {
    throw new Error(
      "Quem já está cadastrado não pode virar vaga reservada. Exclua o convidado e adicione uma nova vaga marcando “Vaga reservada”.",
    );
  }
  const limpo = validarConvidado(dados);
  await conferirVaga(planilha, limpo, opcoes, id);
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
