import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { cookies } from "next/headers";
import { AvisoOffline } from "@/componentes/AvisoOffline";
import { enderecoIcone } from "@/lib/icone";
import { COOKIE_TEMA, COR_TEMA, lerTema } from "@/modulos/tema";
import "./globals.css";

/** Títulos: serifada elegante, com cara de convite de casamento. */
const fonteTitulo = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--fonte-titulo",
  display: "swap",
});

/** Texto e números: sem serifa moderna, boa leitura no celular. */
const fonteTexto = Manrope({
  subsets: ["latin"],
  variable: "--fonte-texto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Casamento S&P",
  description: "Painel de gestão do casamento da Sophia e do Pedro",
  appleWebApp: { capable: true, title: "Casamento S&P", statusBarStyle: "default" },
  icons: {
    // Ícone do navegador acompanha o sistema: claro no modo claro, escuro no modo escuro.
    icon: [
      { url: enderecoIcone(192), media: "(prefers-color-scheme: light)" },
      { url: enderecoIcone(192, "noite"), media: "(prefers-color-scheme: dark)" },
    ],
    // Tela de início do iPhone: um ícone só (o iOS não troca o ícone de web apps pelo tema).
    apple: enderecoIcone(180),
  },
};

async function temaDoCookie() {
  return lerTema((await cookies()).get(COOKIE_TEMA)?.value);
}

export async function generateViewport(): Promise<Viewport> {
  const tema = await temaDoCookie();
  return {
    width: "device-width",
    initialScale: 1,
    // Trava no tamanho padrão: sem zoom ao tocar nos campos nem ao beliscar a tela (pedido do Pedro).
    maximumScale: 1,
    userScalable: false,
    viewportFit: "cover",
    themeColor:
      tema === "auto"
        ? [
            { media: "(prefers-color-scheme: light)", color: COR_TEMA.dia },
            { media: "(prefers-color-scheme: dark)", color: COR_TEMA.noite },
          ]
        : COR_TEMA[tema],
  };
}

export default async function LayoutRaiz({ children }: { children: React.ReactNode }) {
  // O tema vem do cookie já no servidor: a página chega pintada certa, sem piscar. No Auto, o CSS segue o aparelho.
  const tema = await temaDoCookie();
  return (
    <html
      lang="pt-BR"
      className={`${fonteTitulo.variable} ${fonteTexto.variable}`}
      data-tema={tema === "auto" ? undefined : tema}
      suppressHydrationWarning
    >
      <body>
        {children}
        <AvisoOffline />
      </body>
    </html>
  );
}
