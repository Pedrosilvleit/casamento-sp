/**
 * Endereço do ícone do app. O PNG sai com cache longo; a versão no endereço faz celulares,
 * navegadores e a Vercel buscarem o desenho novo. Mude a versão sempre que trocar o ícone.
 */
const VERSAO_ICONE = "2";

export const enderecoIcone = (tamanho: 180 | 192 | 512, tema: "dia" | "noite" = "dia") =>
  `/icone/${tamanho}?v=${VERSAO_ICONE}${tema === "noite" ? "&tema=noite" : ""}`;
