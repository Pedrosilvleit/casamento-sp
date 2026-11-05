"use client";

import { useSyncExternalStore } from "react";

function inscrever(aoMudar: () => void) {
  window.addEventListener("online", aoMudar);
  window.addEventListener("offline", aoMudar);
  return () => {
    window.removeEventListener("online", aoMudar);
    window.removeEventListener("offline", aoMudar);
  };
}

/** Aviso fixo quando o aparelho está sem internet: o app só funciona online. */
export function AvisoOffline() {
  const online = useSyncExternalStore(
    inscrever,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;
  return (
    <div className="aviso-offline" role="status">
      Sem internet. As alterações só são salvas com conexão.
    </div>
  );
}
