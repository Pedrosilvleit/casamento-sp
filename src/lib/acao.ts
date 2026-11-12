/** Estado devolvido pelas ações de formulário: mensagem de erro para mostrar ao usuário. */
export interface EstadoAcao {
  erro?: string;
  /**
   * Pergunta de confirmação: o formulário mostra a mensagem com "Sim" e "Não".
   * No "Sim", reenvia o formulário com o campo `confirmar_extra = sim`.
   */
  confirmar?: string;
  /** Título da janela de confirmação (padrão: "Vagas extras"). */
  tituloConfirmar?: string;
}

/** Executa uma alteração e transforma erros em mensagem para o formulário. */
export async function tentar(fn: () => Promise<unknown>): Promise<EstadoAcao | null> {
  try {
    await fn();
    return null;
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Algo deu errado. Tente de novo." };
  }
}

export function texto(dados: FormData, campo: string): string {
  const valor = dados.get(campo);
  return typeof valor === "string" ? valor : "";
}

export function marcado(dados: FormData, campo: string): boolean {
  return dados.get(campo) === "on" || dados.get(campo) === "sim";
}
