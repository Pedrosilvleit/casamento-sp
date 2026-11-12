import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { AvisoOffline } from "@/componentes/AvisoOffline";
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
  icons: { icon: "/icone/192", apple: "/icone/180" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Trava no tamanho padrão: sem zoom ao tocar nos campos nem ao beliscar a tela (pedido do Pedro).
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f4ee" },
    { media: "(prefers-color-scheme: dark)", color: "#171615" },
  ],
};

export default function LayoutRaiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${fonteTitulo.variable} ${fonteTexto.variable}`}>
      <body>
        {children}
        <AvisoOffline />
      </body>
    </html>
  );
}
