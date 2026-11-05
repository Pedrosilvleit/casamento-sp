import "server-only";
import { CORTEJO, COPIA_DE_FINANCEIRO, LISTA_DE_CONVIDADOS } from "@/modulos/__fixtures__/abas-antigas";
import { PlanilhaGoogle } from "./google";
import { PlanilhaEmMemoria } from "./memoria";
import type { AcessoPlanilha } from "./tipos";

export * from "./tipos";

const ABAS_ANTIGAS_EXEMPLO = {
  "lista de convidados": LISTA_DE_CONVIDADOS,
  "Cópia de FINANCEIRO": COPIA_DE_FINANCEIRO,
  cortejo: CORTEJO,
};

const global = globalThis as unknown as {
  __planilha?: { chave: string; acesso: AcessoPlanilha };
};

/**
 * Devolve o acesso à planilha configurado por variável de ambiente:
 * - PLANILHA_MODO=memoria → planilha falsa em memória (desenvolvimento sem credenciais)
 * - qualquer outro valor  → Google Planilhas com conta de serviço
 *
 * A instância é reaproveitada entre requisições, mas é recriada se a configuração
 * mudar (ex.: o .env.local foi editado com o servidor de desenvolvimento rodando).
 */
export function obterPlanilha(): AcessoPlanilha {
  const memoria = process.env.PLANILHA_MODO === "memoria";
  const chave = memoria ? "memoria" : `google:${process.env.PLANILHA_ID}`;
  if (global.__planilha?.chave !== chave) {
    global.__planilha = {
      chave,
      // Em memória, começa com a reprodução das abas antigas para dar para testar a migração.
      acesso: memoria ? new PlanilhaEmMemoria(structuredClone(ABAS_ANTIGAS_EXEMPLO)) : criarPlanilhaGoogle(),
    };
  }
  return global.__planilha.acesso;
}

function criarPlanilhaGoogle(): AcessoPlanilha {
  const planilhaId = exigirVariavel("PLANILHA_ID");
  const email = exigirVariavel("GOOGLE_CONTA_SERVICO_EMAIL");
  // Na Vercel, as quebras de linha da chave costumam chegar como "\n" literal.
  const chavePrivada = exigirVariavel("GOOGLE_CONTA_SERVICO_CHAVE").replace(/\\n/g, "\n");
  return new PlanilhaGoogle(planilhaId, { email, chavePrivada });
}

function exigirVariavel(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Variável de ambiente ${nome} não configurada.`);
  return valor;
}
