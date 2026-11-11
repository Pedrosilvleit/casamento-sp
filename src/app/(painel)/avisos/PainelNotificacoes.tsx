"use client";

import { useEffect, useState } from "react";
import { Icone } from "@/componentes/Icone";
import { desinscreverAcao, inscreverAcao, testeAcao } from "./acoes";

type Estado =
  | "carregando"
  | "sem-chave"
  | "instalar-iphone"
  | "sem-suporte"
  | "bloqueado"
  | "desligado"
  | "ligado";

const CHAVE_PUBLICA = process.env.NEXT_PUBLIC_VAPID_CHAVE_PUBLICA ?? "";

/** A chave pública VAPID vem em base64 "url"; o navegador quer os bytes. */
function chaveEmBytes(base64: string): Uint8Array<ArrayBuffer> {
  const preenchido = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  const texto = atob(preenchido.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(new ArrayBuffer(texto.length));
  for (let i = 0; i < texto.length; i++) bytes[i] = texto.charCodeAt(i);
  return bytes;
}

function ehIphone(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
}

function abertoComoApp(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function nomeDoAparelho(): string {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Windows/.test(ua)) return "Windows";
  if (/Mac/.test(ua)) return "Mac";
  return "Navegador";
}

async function registro() {
  await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}

/** Cartão para ligar/desligar as notificações neste aparelho. */
export function PainelNotificacoes() {
  const [estado, setEstado] = useState<Estado>("carregando");
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  useEffect(() => {
    (async () => {
      if (!CHAVE_PUBLICA) return setEstado("sem-chave");
      const temSuporte = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!temSuporte) return setEstado(ehIphone() && !abertoComoApp() ? "instalar-iphone" : "sem-suporte");
      if (Notification.permission === "denied") return setEstado("bloqueado");
      const reg = await registro();
      const inscricao = await reg.pushManager.getSubscription();
      if (inscricao && Notification.permission === "granted") {
        // Garante que este aparelho está guardado na planilha (ex.: depois de trocar de ambiente).
        await inscreverAcao(inscricao.toJSON() as never, nomeDoAparelho());
        setEstado("ligado");
      } else {
        setEstado("desligado");
      }
    })().catch(() => setEstado("sem-suporte"));
  }, []);

  async function ativar() {
    setOcupado(true);
    setMensagem(null);
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") {
        setEstado(permissao === "denied" ? "bloqueado" : "desligado");
        return;
      }
      const reg = await registro();
      const inscricao =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveEmBytes(CHAVE_PUBLICA) }));
      const r = await inscreverAcao(inscricao.toJSON() as never, nomeDoAparelho());
      if (r.erro) throw new Error(r.erro);
      setEstado("ligado");
      setMensagem({ tipo: "ok", texto: "Pronto! Você vai ser avisado quando a outra pessoa mexer no app." });
    } catch (erro) {
      setMensagem({ tipo: "erro", texto: erro instanceof Error ? erro.message : "Não deu para ativar." });
    } finally {
      setOcupado(false);
    }
  }

  async function desativar() {
    setOcupado(true);
    setMensagem(null);
    try {
      const reg = await registro();
      const inscricao = await reg.pushManager.getSubscription();
      if (inscricao) {
        await desinscreverAcao(inscricao.endpoint);
        await inscricao.unsubscribe();
      }
      setEstado("desligado");
    } finally {
      setOcupado(false);
    }
  }

  async function testar() {
    setOcupado(true);
    setMensagem(null);
    const r = await testeAcao();
    setMensagem(
      r.erro
        ? { tipo: "erro", texto: r.erro }
        : { tipo: "ok", texto: "Notificação de teste enviada. Deve chegar em alguns segundos." },
    );
    setOcupado(false);
  }

  return (
    <section className={`cartao notificacoes notificacoes-${estado}`} aria-live="polite">
      <span className="notificacoes-icone" aria-hidden="true">
        <Icone nome="sino" tamanho={22} />
      </span>
      <div className="notificacoes-texto">
        <strong>Notificações neste aparelho</strong>
        {estado === "carregando" && <p>Verificando…</p>}
        {estado === "sem-chave" && <p>As notificações ainda não foram configuradas no servidor.</p>}
        {estado === "instalar-iphone" && (
          <p>
            No iPhone, as notificações só funcionam com o app instalado: no Safari, toque em{" "}
            <strong>Compartilhar → Adicionar à Tela de Início</strong> e abra o app por lá.
          </p>
        )}
        {estado === "sem-suporte" && <p>Este navegador não aceita notificações. Tente pelo Chrome ou pelo app instalado.</p>}
        {estado === "bloqueado" && (
          <p>
            As notificações foram bloqueadas neste aparelho. Libere nas configurações do navegador (ou do
            app) para o site do casamento e volte aqui.
          </p>
        )}
        {estado === "desligado" && <p>Receba um aviso quando a outra pessoa adicionar ou mudar algo no app.</p>}
        {estado === "ligado" && <p>Ativas. Você recebe um aviso quando a outra pessoa mexer no app.</p>}
        {mensagem && <p className={mensagem.tipo === "erro" ? "erro" : "sucesso"}>{mensagem.texto}</p>}
      </div>
      <div className="notificacoes-acoes">
        {estado === "desligado" && (
          <button type="button" onClick={ativar} disabled={ocupado}>
            {ocupado ? "Ativando…" : "Ativar"}
          </button>
        )}
        {estado === "ligado" && (
          <>
            <button type="button" className="secundario" onClick={testar} disabled={ocupado}>
              Enviar teste
            </button>
            <button type="button" className="link" onClick={desativar} disabled={ocupado}>
              Desativar
            </button>
          </>
        )}
      </div>
    </section>
  );
}
