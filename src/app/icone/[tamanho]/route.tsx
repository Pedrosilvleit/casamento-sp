import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

const TAMANHOS = new Set([180, 192, 512]);

/** Monograma P&S (o do convite) nas duas versões: tinta escura (claro) e creme (escuro). */
const monograma = (versao: "claro" | "escuro") =>
  readFile(join(process.cwd(), "src/app/icone/logo", `ps-${versao}.png`)).then(
    (b) => `data:image/png;base64,${b.toString("base64")}`,
  );

/**
 * Ícone do app em PNG (180 para iPhone, 192 e 512 para Android/PWA), com o monograma P&S do convite.
 * - Claro (padrão): papel creme, anel dourado e o P&S em tinta escura.
 * - Escuro (`?tema=noite`): fundo noite, anel dourado e o P&S em creme.
 */
export async function GET(requisicao: Request, contexto: { params: Promise<{ tamanho: string }> }) {
  const escuro = new URL(requisicao.url).searchParams.get("tema") === "noite";
  const { tamanho: texto } = await contexto.params;
  const tamanho = Number(texto);
  if (!TAMANHOS.has(tamanho)) return new Response("Tamanho inválido", { status: 404 });

  const logo = await monograma(escuro ? "escuro" : "claro");
  const altura = Math.round(tamanho * 0.44);

  // Sem margem: o sistema arredonda os cantos, e o desenho cabe na área segura do "maskable".
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: escuro ? "radial-gradient(circle at 85% 0%, #4A0A30 0%, #160A11 60%)" : "#FBF3E8",
        }}
      >
        <div
          style={{
            width: "72%",
            height: "72%",
            borderRadius: "50%",
            border: `${Math.max(2, tamanho * 0.012)}px solid ${escuro ? "#E2B95E" : "#C9A24D"}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem dentro do ImageResponse */}
          <img src={logo} height={altura} width={Math.round((altura * 689) / 810)} alt="" />
        </div>
      </div>
    ),
    { width: tamanho, height: tamanho },
  );
}
