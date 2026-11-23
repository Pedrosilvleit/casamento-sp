import type { Viewport } from "next";
import { EB_Garamond, Great_Vibes, Pinyon_Script } from "next/font/google";
import "./convite.css";

/** Caligrafia do convite: nomes dos noivos e monograma do selo. */
const fonteCaligrafia = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--fonte-caligrafia",
  display: "swap",
});

/** Só para o "S" maiúsculo dos textos em caligrafia (o da Pinyon parece um "L"). */
const fonteCaligrafiaS = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--fonte-caligrafia-s",
  display: "swap",
});

/** Só para as letras com circunflexo dos títulos (ê, â, ô): na Cormorant o acento fica alto e solto. */
const fonteAcento = EB_Garamond({
  subsets: ["latin"],
  weight: "500",
  variable: "--fonte-acento",
  display: "swap",
});

/** O convite é sempre claro, como papel, mesmo com o aparelho no modo escuro. */
export const viewport: Viewport = { themeColor: "#f7f4ee", colorScheme: "light" };

/** Site público do convite: sem login, sem menu do painel. */
export default function LayoutConvite({ children }: { children: React.ReactNode }) {
  return <div className={`convite-raiz ${fonteCaligrafia.variable} ${fonteCaligrafiaS.variable} ${fonteAcento.variable}`}>{children}</div>;
}
