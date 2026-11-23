import type { Metadata } from "next";
import { obterPlanilha } from "@/lib/planilha";
import { abrirConvite, primeiroNome, type GrupoConvite } from "@/modulos/convite";
import { CONVITE, linkAgenda, linkGoogleMaps, linkMapaEmbutido, linkWaze } from "@/modulos/convite-info";
import { Confirmacao } from "./Confirmacao";
import { ContagemPlacas } from "./ContagemPlacas";
import { MuralFotos } from "./MuralFotos";
import { FOTOS_CONVITE } from "@/modulos/convite-fotos";
import { AvisoVolume } from "./AvisoVolume";
import { BotaoMusica } from "./BotaoMusica";
import { Capa } from "./Capa";
import { Caligrafia, LogoPS, Papel, Titulo } from "./Ornamentos";
import { Revelar } from "./Revelar";

/*
 * O site do convite usa o monograma P&S (public/convite/logo-ps.png), não o ícone "S&P" do painel:
 * na aba do navegador, na tela de início do celular e na prévia do link (WhatsApp, Instagram…).
 * Os PNGs (icone-*.png e compartilhar.jpg) foram gerados do logo; o "?v=" faz os apps buscarem o novo.
 */
const VERSAO_ICONES = "2";

export const metadata: Metadata = {
  title: "Pedro & Sophia · 25.07.2027",
  description: "Você está convidado para o nosso casamento. Confirme sua presença.",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: `/convite/icone-32.png?v=${VERSAO_ICONES}`, sizes: "32x32", type: "image/png" },
      { url: `/convite/icone-192.png?v=${VERSAO_ICONES}`, sizes: "192x192", type: "image/png" },
    ],
    apple: `/convite/icone-180.png?v=${VERSAO_ICONES}`,
  },
  appleWebApp: { capable: true, title: "Pedro & Sophia", statusBarStyle: "default" },
  // "Adicionar à tela inicial" no Android: o manifesto do convite, com o monograma (o do painel tem o S&P).
  manifest: "/convite/manifest.webmanifest",
  openGraph: {
    title: "Pedro & Sophia · 25 de julho de 2027",
    description: "Você está convidado para o nosso casamento. Confirme sua presença.",
    type: "website",
    locale: "pt_BR",
    images: [{ url: `/convite/compartilhar.jpg?v=${VERSAO_ICONES}`, width: 1200, height: 630, alt: "Monograma P&S" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pedro & Sophia · 25 de julho de 2027",
    description: "Você está convidado para o nosso casamento. Confirme sua presença.",
    images: [`/convite/compartilhar.jpg?v=${VERSAO_ICONES}`],
  },
};

/** Sempre na hora: a presença muda e o link pessoal precisa ler a planilha atual. */
export const dynamic = "force-dynamic";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

function dataPorExtenso(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  const semana = SEMANA[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
  return { dia: d, mes: MESES[m - 1], ano: a, semana };
}

/**
 * Atalhos da página da mensagem, no estilo da referência (referencia/site_casamento/Botões de atalho.png):
 * círculo com o ícone de traço e um texto curto embaixo. Os ícones são recortes da própria referência
 * (public/convite/atalhos). Sem `href`: a página ainda não existe e o atalho aparece como "em breve".
 */
const ATALHOS: { icone: "taca" | "igreja" | "fotos" | "presente"; texto: string; href: string | null }[] = [
  { icone: "taca", texto: "Confirmar Presença", href: "#confirmar" },
  { icone: "igreja", texto: "Local Cerimônia e Buffet", href: "#local" },
  { icone: "fotos", texto: "Nossos Momentos", href: "#fotos" },
  { icone: "presente", texto: "Lista de Presentes", href: null },
];

function Atalhos() {
  return (
    <nav className="cv-atalhos" aria-label="Atalhos do convite">
      {ATALHOS.map((a) => {
        const conteudo = (
          <>
            <span className="cv-atalho-circulo" aria-hidden="true">
              <span className="cv-atalho-icone" data-icone={a.icone} />
            </span>
            <span className="cv-atalho-texto">{a.texto}</span>
            {!a.href && <small className="cv-atalho-breve">em breve</small>}
          </>
        );
        return a.href ? (
          <a key={a.icone} className="cv-atalho" href={a.href}>
            {conteudo}
          </a>
        ) : (
          <span key={a.icone} className="cv-atalho cv-atalho-desligado" aria-disabled="true">
            {conteudo}
          </span>
        );
      })}
    </nav>
  );
}

/** "19:00" → "19h"; "19:30" → "19h30". */
function horaPorExtenso(hora: string): string {
  return hora.replace(":00", "h").replace(":", "h");
}

/** Nome que vai no envelope ("Para Família Souza") quando o convidado chega pelo link pessoal. */
function nomeNoEnvelope(grupo: GrupoConvite): string {
  return grupo.familia || grupo.membros[0]?.nome || "";
}

function saudacao(grupo: GrupoConvite): string {
  const nomes = grupo.membros.map((m) => primeiroNome(m.nome));
  if (nomes.length <= 2) return nomes.join(" e ");
  return `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}

export default async function PaginaConvite({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  let grupo: GrupoConvite | null = null;
  if (c) {
    try {
      grupo = await abrirConvite(obterPlanilha(), c);
    } catch {
      grupo = null; // sem planilha: o convidado ainda pode buscar o nome
    }
  }
  const prazo = dataPorExtenso(CONVITE.prazoResposta);
  const quando = dataPorExtenso(CONVITE.data);
  const varios = Boolean(grupo && grupo.membros.length > 1);

  return (
    <div className="cv">
      <AvisoVolume />
      <BotaoMusica />
      <Capa destinatario={grupo ? nomeNoEnvelope(grupo) : undefined} carta={<CartaoConvite grupo={grupo} />} />

      {/* ---------- o convite ---------- */}
      <header className="cv-capa">
        <div className="cv-cartao">
          <CartaoConvite grupo={grupo} />
        </div>
      </header>

      <main>
        {/* ---------- mensagem do casal, com a foto ---------- */}
        <Revelar as="section" className="cv-mensagem" id="mensagem">
          <figure className="cv-mensagem-foto">
            {CONVITE.fotoCasal ? (
              // eslint-disable-next-line @next/next/no-img-element -- foto fixa do casal
              <img src={CONVITE.fotoCasal} alt="Pedro e Sophia" draggable={false} />
            ) : (
              <div className="cv-mensagem-foto-vazia" aria-hidden="true">
                <Papel />
                <LogoPS />
              </div>
            )}
          </figure>
          <div className="cv-mensagem-texto">
            {CONVITE.mensagem.map((paragrafo) => (
              <p key={paragrafo}>{paragrafo}</p>
            ))}
            <p className="cv-mensagem-carinho">Com carinho,</p>
            <p className="cv-mensagem-nomes">
              <Caligrafia texto={CONVITE.noivos.ele} />
              <span className="cv-e">&amp;</span>
              <Caligrafia texto={CONVITE.noivos.ela} />
            </p>
          </div>
          <Atalhos />
        </Revelar>

        {/* ---------- contagem regressiva ---------- */}
        <Revelar as="section" className="cv-contagem-pagina" id="contagem">
          <div className="cv-contagem-texto">
            <h2>
              <Titulo texto={CONVITE.contagem.titulo} />
            </h2>
            {CONVITE.contagem.paragrafos.map((paragrafo) => (
              <p key={paragrafo}>{paragrafo}</p>
            ))}
            <p className="cv-contagem-fecho">{CONVITE.contagem.fecho}</p>
          </div>
          <div className="cv-fio" aria-hidden="true" />
          <ContagemPlacas agoraServidor={Date.now()} />
        </Revelar>

        {/* ---------- local: endereço, mapa e os botões do Maps e do Waze ---------- */}
        <Revelar as="section" className="cv-local" id="local">
          <div className="cv-local-texto">
            <p className="cv-sobretitulo">Cerimônia e recepção</p>
            <h2>Onde vamos celebrar</h2>
            <p className="cv-local-nome">
              <Caligrafia texto={CONVITE.local} />
            </p>
            <address className="cv-local-endereco">
              {CONVITE.endereco.map((linha) => (
                <span key={linha}>{linha}</span>
              ))}
            </address>
            <p className="cv-local-quando">
              {quando.dia} de {quando.mes} de {quando.ano}, às {horaPorExtenso(CONVITE.hora)}
            </p>
            <div className="cv-fio" aria-hidden="true" />
            <p className="cv-local-chamada">Como chegar</p>
            <div className="cv-local-botoes">
              <a className="cv-botao" href={linkGoogleMaps()} target="_blank" rel="noreferrer">
                Google Maps
              </a>
              <a className="cv-botao" href={linkWaze()} target="_blank" rel="noreferrer">
                Waze
              </a>
            </div>
          </div>
          <div className="cv-local-mapa">
            <iframe
              src={linkMapaEmbutido()}
              title={`Mapa: ${CONVITE.local}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </Revelar>

        {/* ---------- confirmação ---------- */}
        <Revelar as="section" className="cv-confirmar" id="confirmar">
          <div className="cv-confirmar-titulo">
            <p className="cv-sobretitulo">Confirmação de presença</p>
            <h2>
              <Titulo texto={varios ? "Vocês vêm?" : "Você vem?"} />
            </h2>
            <p className="cv-prazo">
              Por gentileza, responda até {prazo.dia} de {prazo.mes}.
            </p>
          </div>
          <div className="cv-confirmar-divisor" aria-hidden="true" />
          <div className="cv-confirmar-form">
            <Confirmacao grupoInicial={grupo ? { id: c!, grupo } : null} linkAgenda={linkAgenda()} />
          </div>
          <LogoPS className="cv-confirmar-logo" />
        </Revelar>

        {/* ---------- mural de fotos do pré-wedding ---------- */}
        {FOTOS_CONVITE.length > 0 && (
          <Revelar as="section" className="cv-mural" id="fotos">
            <div className="cv-mural-titulo">
              <p className="cv-sobretitulo">Pré-wedding</p>
              <h2>
                <Titulo texto="Nossos momentos" />
              </h2>
              <p className="cv-mural-dica">Toque numa foto para ver de perto.</p>
            </div>
            <MuralFotos fotos={FOTOS_CONVITE} />
          </Revelar>
        )}
      </main>

      <footer className="cv-rodape">
        <LogoPS className="cv-rodape-logo" />
        <p>com carinho,</p>
        <strong>
          <Caligrafia texto={`${CONVITE.noivos.ele} & ${CONVITE.noivos.ela}`} />
        </strong>
      </footer>
    </div>
  );
}

/**
 * O conteúdo do cartão do convite. Aparece em dois lugares com o mesmo tamanho: dentro do envelope
 * (a carta que sobe) e na página. No fim da abertura, a carta assenta exatamente sobre o cartão da página.
 */
function CartaoConvite({ grupo }: { grupo: GrupoConvite | null }) {
  const data = dataPorExtenso(CONVITE.data);
  const varios = Boolean(grupo && grupo.membros.length > 1);
  return (
    <>
      {/* em cima: logo, saudação e convite */}
      <div className="cv-faixa cv-faixa-topo">
        <LogoPS className="cv-logo" />
        {grupo && (
          <p className="cv-saudacao">
            <Caligrafia texto={`${saudacao(grupo)},`} />
          </p>
        )}
        <p className="cv-chamada">{varios ? CONVITE.chamada.replace("você", "vocês") : CONVITE.chamada}</p>
      </div>

      {/* no meio: os nomes (numa linha só quando a tela é deitada) */}
      <h1 className="cv-nomes">
        <span>
          <Caligrafia texto={CONVITE.noivos.ele} />
        </span>
        <span className="cv-e">&amp;</span>
        <span>
          <Caligrafia texto={CONVITE.noivos.ela} />
        </span>
      </h1>

      {/* embaixo: a data em bloco de convite e a hora */}
      <div className="cv-faixa cv-faixa-base">
        <p className="cv-quando">
          <span className="cv-quando-lado">{data.semana}</span>
          <span className="cv-quando-dia">{data.dia}</span>
          <span className="cv-quando-lado">
            {data.mes}
            <br />
            {data.ano}
          </span>
        </p>
        <p className="cv-hora">às {horaPorExtenso(CONVITE.hora)}</p>
      </div>
    </>
  );
}
