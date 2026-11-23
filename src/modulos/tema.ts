/**
 * Aparência do painel: Claro ("dia"), Escuro ("noite") ou Convite ("convite": papel branco,
 * preto e dourado, como o site do convite). Fica num cookie, por aparelho. O antigo "Auto" virou Claro.
 */
export type Tema = "dia" | "noite" | "convite";

export const COOKIE_TEMA = "tema";

export const ROTULO_TEMA: Record<Tema, string> = { dia: "Claro", noite: "Escuro", convite: "Convite" };

/** Cor da barra do navegador/sistema em cada tema. */
export const COR_TEMA: Record<Tema, string> = { dia: "#FBF3E8", noite: "#160A11", convite: "#F5F2EC" };

export function lerTema(valor: string | undefined): Tema {
  return valor === "noite" || valor === "convite" ? valor : "dia";
}
