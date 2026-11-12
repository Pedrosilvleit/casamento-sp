/**
 * Números dos gráficos do Início (regras puras). Cada função recebe os dados já carregados.
 */

export interface ItemRanking {
  id: string;
  rotulo: string;
  valor: number;
  /** Informação extra para a dica (ex.: "3 confirmados"). */
  detalhe?: string;
}

/** Maiores primeiro; acima de `limite` itens, o resto vira um item "Outros" no fim. */
export function ranquear(itens: ItemRanking[], limite: number, rotuloOutros = "Outros"): ItemRanking[] {
  const ordenados = itens.filter((i) => i.valor > 0).sort((a, b) => b.valor - a.valor || a.rotulo.localeCompare(b.rotulo, "pt-BR"));
  if (ordenados.length <= limite) return ordenados;
  const resto = ordenados.slice(limite - 1);
  const soma = Math.round(resto.reduce((t, i) => t + i.valor * 100, 0)) / 100;
  return [
    ...ordenados.slice(0, limite - 1),
    { id: "outros", rotulo: `${rotuloOutros} (${resto.length})`, valor: soma },
  ];
}

interface ConvidadoPainel {
  familiaId: string;
  presenca: "pendente" | "confirmado" | "nao_vai";
}

/** Convidados por família (os sem família ficam de fora), com quantos confirmaram. */
export function convidadosPorFamilia(
  convidados: ConvidadoPainel[],
  familias: { id: string; nome: string }[],
  limite = 8,
): ItemRanking[] {
  const nomes = new Map(familias.map((f) => [f.id, f.nome]));
  const porFamilia = new Map<string, { total: number; confirmados: number }>();
  for (const c of convidados) {
    if (!c.familiaId || !nomes.has(c.familiaId)) continue;
    const x = porFamilia.get(c.familiaId) ?? { total: 0, confirmados: 0 };
    x.total++;
    if (c.presenca === "confirmado") x.confirmados++;
    porFamilia.set(c.familiaId, x);
  }
  return ranquear(
    [...porFamilia].map(([id, x]) => ({
      id,
      rotulo: nomes.get(id)!,
      valor: x.total,
      detalhe: `${x.confirmados} de ${x.total} confirmados`,
    })),
    limite,
    "Outras famílias",
  );
}

export interface ValorNoMes {
  mes: string;
  valor: number;
}

/** Soma por mês (AAAA-MM), em ordem, preenchendo com zero os meses vazios no meio. */
export function somarPorMes(itens: { data: string; valor: number }[]): ValorNoMes[] {
  const porMes = new Map<string, number>();
  for (const i of itens) {
    const mes = i.data.slice(0, 7);
    porMes.set(mes, (porMes.get(mes) ?? 0) + Math.round(i.valor * 100));
  }
  if (porMes.size === 0) return [];
  const meses = [...porMes.keys()].sort();
  const saida: ValorNoMes[] = [];
  for (let mes = meses[0]; mes <= meses[meses.length - 1]; mes = proximoMes(mes)) {
    saida.push({ mes, valor: (porMes.get(mes) ?? 0) / 100 });
  }
  return saida;
}

function proximoMes(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
}

/** Gastos (saídas) de um mês por categoria, maiores primeiro. */
export function gastosPorCategoria(
  lancamentos: { data: string; tipo: "entrada" | "saida"; valor: number; categoriaId: string }[],
  categorias: { id: string; nome: string; diario: boolean }[],
  mes: string,
  limite = 7,
): ItemRanking[] {
  const porCat = new Map<string, number>();
  for (const l of lancamentos) {
    if (l.tipo !== "saida" || !l.data.startsWith(mes)) continue;
    porCat.set(l.categoriaId, (porCat.get(l.categoriaId) ?? 0) + Math.round(l.valor * 100));
  }
  const cats = new Map(categorias.map((c) => [c.id, c]));
  return ranquear(
    [...porCat].map(([id, c]) => ({
      id,
      rotulo: cats.get(id)?.nome ?? "Sem categoria",
      valor: c / 100,
      detalhe: cats.get(id)?.diario ? "dia a dia" : "conta",
    })),
    limite,
    "Outras categorias",
  );
}

/** Contagem das respostas dos convidados, na ordem da barra (confirmados, sem resposta, não vão). */
export function respostas(convidados: ConvidadoPainel[]) {
  const conta = (p: ConvidadoPainel["presenca"]) => convidados.filter((c) => c.presenca === p).length;
  return { confirmados: conta("confirmado"), pendentes: conta("pendente"), naoVao: conta("nao_vai") };
}
