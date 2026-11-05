import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite um build separado (ex.: testes locais) sem atrapalhar o `next dev`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
