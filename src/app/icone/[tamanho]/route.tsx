import { ImageResponse } from "next/og";

const TAMANHOS = new Set([180, 192, 512]);

/** Ícone do app em PNG (180 para iPhone, 192 e 512 para Android/PWA). */
export async function GET(_requisicao: Request, contexto: { params: Promise<{ tamanho: string }> }) {
  const { tamanho: texto } = await contexto.params;
  const tamanho = Number(texto);
  if (!TAMANHOS.has(tamanho)) return new Response("Tamanho inválido", { status: 404 });

  // Quadrado com o degradê pôr do sol tropical e "S&P" em branco (sem margem: serve também como "maskable").
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #8F0054 0%, #D2007F 36%, #FF7A00 76%, #FFB703 100%)",
          color: "#FFFFFF",
          fontSize: tamanho * 0.34,
          fontWeight: 600,
          fontFamily: "Georgia, serif",
          letterSpacing: -tamanho * 0.004,
        }}
      >
        S&amp;P
      </div>
    ),
    { width: tamanho, height: tamanho },
  );
}
