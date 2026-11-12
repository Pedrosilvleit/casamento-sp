import type { MetadataRoute } from "next";
import { enderecoIcone } from "@/lib/icone";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Casamento Sophia & Pedro",
    short_name: "Casamento S&P",
    description: "Painel de gestão do casamento da Sophia e do Pedro",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FBF3E8",
    theme_color: "#FBF3E8",
    icons: [
      { src: enderecoIcone(192), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: enderecoIcone(512), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: enderecoIcone(512), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
