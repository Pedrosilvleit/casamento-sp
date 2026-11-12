import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite um build separado (ex.: testes locais) sem atrapalhar o `next dev`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // A Agenda era uma aba dos Lançamentos Casal (notificações antigas apontam para lá).
  async redirects() {
    return [{ source: "/casal/agenda", destination: "/agenda", permanent: false }];
  },
};

export default nextConfig;
