import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite um build separado (ex.: testes locais) sem atrapalhar o `next dev`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // O ícone do app lê o monograma P&S do disco: garante que os PNGs vão junto no deploy.
  outputFileTracingIncludes: { "/icone/[tamanho]": ["./src/app/icone/logo/*.png"] },
  // A Agenda era uma aba dos Lançamentos Casal (notificações antigas apontam para lá).
  async redirects() {
    return [{ source: "/casal/agenda", destination: "/agenda", permanent: false }];
  },
};

export default nextConfig;
