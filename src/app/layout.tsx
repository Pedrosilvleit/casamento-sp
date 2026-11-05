import type { Metadata, Viewport } from "next";
import { AvisoOffline } from "@/componentes/AvisoOffline";
import "./globals.css";

export const metadata: Metadata = {
  title: "Casamento S&P",
  description: "Painel de gestão do casamento da Sophia e do Pedro",
  appleWebApp: { capable: true, title: "Casamento S&P", statusBarStyle: "default" },
  icons: { icon: "/icone/192", apple: "/icone/180" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf8f5" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1917" },
  ],
};

export default function LayoutRaiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <AvisoOffline />
      </body>
    </html>
  );
}
