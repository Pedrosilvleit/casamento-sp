import { ImageResponse } from "next/og";

const TAMANHOS = new Set([180, 192, 512]);

/** Ícone do app em PNG (180 para iPhone, 192 e 512 para Android/PWA). */
export async function GET(_requisicao: Request, contexto: { params: Promise<{ tamanho: string }> }) {
  const { tamanho: texto } = await contexto.params;
  const tamanho = Number(texto);
  if (!TAMANHOS.has(tamanho)) return new Response("Tamanho inválido", { status: 404 });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#8a5a44",
          color: "#ffffff",
          fontSize: tamanho * 0.34,
          fontWeight: 700,
          letterSpacing: tamanho * -0.01,
        }}
      >
        S&amp;P
      </div>
    ),
    { width: tamanho, height: tamanho },
  );
}
