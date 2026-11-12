/** Aparência do painel: Claro ("dia"), Escuro ("noite") ou Auto (segue o aparelho). Fica num cookie, por aparelho. */
export type Tema = "dia" | "noite" | "auto";

export const COOKIE_TEMA = "tema";

export const ROTULO_TEMA: Record<Tema, string> = { dia: "Claro", noite: "Escuro", auto: "Auto" };

/** Cor da barra do navegador/sistema em cada tema. */
export const COR_TEMA = { dia: "#FBF3E8", noite: "#160A11" } as const;

export function lerTema(valor: string | undefined): Tema {
  return valor === "dia" || valor === "noite" ? valor : "auto";
}
