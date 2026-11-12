import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

const TAMANHOS = new Set([180, 192, 512]);

const fontes = () =>
  Promise.all(
    ["CormorantGaramond-SemiBold.ttf", "CormorantGaramond-SemiBoldItalic.ttf"].map((nome) =>
      readFile(join(process.cwd(), "src/app/icone/fontes", nome)),
    ),
  );

/**
 * Ícone do app em PNG (180 para iPhone, 192 e 512 para Android/PWA).
 * - Claro (padrão): degradê pôr do sol com "S&P" em branco.
 * - Escuro (`?tema=noite`): fundo noite com o anel dourado do monograma, como na prancha.
 */
export async function GET(requisicao: Request, contexto: { params: Promise<{ tamanho: string }> }) {
  const escuro = new URL(requisicao.url).searchParams.get("tema") === "noite";
  const { tamanho: texto } = await contexto.params;
  const tamanho = Number(texto);
  if (!TAMANHOS.has(tamanho)) return new Response("Tamanho inválido", { status: 404 });

  const [normal, italico] = await fontes();

  // Sem margem: o sistema arredonda os cantos, e o desenho cabe na área segura do "maskable".
  return new ImageResponse(
    escuro ? (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 85% 0%, #4A0A30 0%, #160A11 60%)",
        }}
      >
        <div
          style={{
            width: "72%",
            height: "72%",
            borderRadius: "50%",
            border: `${Math.max(2, tamanho * 0.012)}px solid #E2B95E`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#FBEFE4",
            fontWeight: 600,
            lineHeight: 1,
          }}
        >
          <span style={{ fontSize: tamanho * 0.3, fontStyle: "normal", fontFamily: "CormorantReta" }}>S</span>
          <span
            style={{
            fontSize: tamanho * 0.19,
            fontStyle: "italic",
            fontFamily: "CormorantItalica",
            color: escuro ? "#E2B95E" : "#FFFFFF",
            margin: `0 ${-tamanho * 0.015}px`,
            paddingTop: tamanho * 0.04,
          }}
        >
          &amp;
        </span>
          <span style={{ fontSize: tamanho * 0.3, fontStyle: "normal", fontFamily: "CormorantReta" }}>P</span>
        </div>
      </div>
    ) : (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #8F0054 0%, #D2007F 36%, #FF7A00 76%, #FFB703 100%)",
          color: "#FFFFFF",
          fontWeight: 600,
          lineHeight: 1,
        }}
      >
        <span style={{ fontSize: tamanho * 0.42, fontStyle: "normal", fontFamily: "CormorantReta" }}>S</span>
        <span
          style={{
            fontSize: tamanho * 0.26,
            fontStyle: "italic",
            fontFamily: "CormorantItalica",
            color: escuro ? "#E2B95E" : "#FFFFFF",
            margin: `0 ${-tamanho * 0.015}px`,
            paddingTop: tamanho * 0.04,
          }}
        >
          &amp;
        </span>
        <span style={{ fontSize: tamanho * 0.42, fontStyle: "normal", fontFamily: "CormorantReta" }}>P</span>
      </div>
    ),
    {
      width: tamanho,
      height: tamanho,
      fonts: [
        { name: "CormorantReta", data: normal, weight: 600, style: "normal" },
        { name: "CormorantItalica", data: italico, weight: 600, style: "italic" },
      ],
    },
  );
}
