"use client";

import { useEffect } from "react";

/** Registra o service worker (necessário para as notificações chegarem com o app fechado). */
export function RegistrarServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* sem service worker o app funciona igual, só não recebe notificações */
      });
    }
  }, []);
  return null;
}
