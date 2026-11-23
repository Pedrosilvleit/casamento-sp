"use client";

import { useSyncExternalStore } from "react";

/*
 * Música do convite ("Can't Take My Eyes Off You", de referencia/site_casamento, convertida para MP3).
 * Os celulares só deixam tocar som depois de um toque: por isso ela começa no toque no selo
 * (ou no "Pular") e pula para 1:17 no toque em "Enviar resposta" com alguém confirmado.
 * Toca a música inteira, uma vez. O botão do canto pausa e volta a tocar.
 */

const ARQUIVO = "/convite/musica.mp3";
/** Onde a música vai quando a pessoa confirma a presença (1:17). */
export const MOMENTO_CONFIRMOU = 77;
const VOLUME = 0.8;
const SUBIDA_MS = 2000;

let audio: HTMLAudioElement | null = null;
/** A pessoa pausou no botão: os próximos toques (ex.: confirmar) não voltam a tocar sozinhos. */
let pausadaPelaPessoa = false;
let iniciada = false;
const ouvintes = new Set<() => void>();

function avisar() {
  ouvintes.forEach((f) => f());
}

function obterAudio(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio(ARQUIVO);
    audio.preload = "auto";
    audio.addEventListener("play", avisar);
    audio.addEventListener("pause", avisar);
    audio.addEventListener("ended", avisar);
  }
  return audio;
}

/** Começa a baixar a música antes do toque, para ela sair na hora. */
export function prepararMusica() {
  obterAudio();
}

/** Sobe o volume aos poucos (no iPhone o volume é do aparelho, e isto não faz diferença). */
function subirVolume(a: HTMLAudioElement) {
  const inicio = performance.now();
  const passo = (agora: number) => {
    const t = Math.min(1, (agora - inicio) / SUBIDA_MS);
    a.volume = VOLUME * t;
    if (t < 1 && !a.paused) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

function irPara(a: HTMLAudioElement, segundos: number) {
  const pular = () => {
    try {
      a.currentTime = segundos;
    } catch {
      // ainda sem dados: fica do começo
    }
  };
  if (a.readyState >= 1) pular();
  else a.addEventListener("loadedmetadata", pular, { once: true });
}

/**
 * Toca a música (chamar dentro de um toque da pessoa). Com `desde`, pula para esse momento.
 * Se a pessoa pausou no botão, só muda o momento, sem voltar a tocar.
 */
export function tocarMusica(desde?: number) {
  const a = obterAudio();
  if (desde !== undefined) irPara(a, desde);
  if (pausadaPelaPessoa) return;
  if (!a.paused) return;
  iniciada = true;
  a.volume = 0;
  a.play().then(
    () => subirVolume(a),
    () => avisar(), // o navegador recusou: o botão do canto fica em "tocar"
  );
  avisar();
}

/** Botão do canto: pausa ou volta a tocar. */
export function alternarMusica() {
  const a = obterAudio();
  if (a.paused) {
    pausadaPelaPessoa = false;
    iniciada = true;
    if (a.ended) a.currentTime = 0;
    a.volume = VOLUME;
    void a.play().catch(() => avisar());
  } else {
    pausadaPelaPessoa = true;
    a.pause();
  }
  avisar();
}

function assinar(f: () => void) {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}

const estadoServidor = { tocando: false, iniciada: false };
let ultimo = estadoServidor;
function lerEstado() {
  const tocando = Boolean(audio && !audio.paused);
  if (tocando !== ultimo.tocando || iniciada !== ultimo.iniciada) ultimo = { tocando, iniciada };
  return ultimo;
}

/** Estado da música para o botão do canto. */
export function useMusica() {
  return useSyncExternalStore(assinar, lerEstado, () => estadoServidor);
}
