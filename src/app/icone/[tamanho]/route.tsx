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
          background: "#5c705e",
          color: "#f8f4ee",
          fontSize: tamanho * 0.32,
          fontWeight: 600,
          fontFamily: "Georgia, serif",
          letterSpacing: tamanho * 0.005,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "74%",
            height: "74%",
            borderRadius: "50%",
            border: `${Math.max(2, tamanho * 0.012)}px solid #d8bd8a`,
          }}
        >
          S&amp;P
        </div>
      </div>
    ),
    { width: tamanho, height: tamanho },
  );
}
