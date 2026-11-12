// Service worker do Casamento S&P: recebe as notificações e abre a tela certa ao tocar.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (evento) => evento.waitUntil(self.clients.claim()));

self.addEventListener("push", (evento) => {
  let dados = {};
  try {
    dados = evento.data ? evento.data.json() : {};
  } catch {
    dados = { texto: evento.data ? evento.data.text() : "" };
  }
  const titulo = dados.titulo || "Casamento S&P";
  evento.waitUntil(
    self.registration.showNotification(titulo, {
      body: dados.texto || "Tem novidade no app.",
      icon: "/icone/192?v=2",
      badge: "/icone/192?v=2",
      tag: dados.etiqueta || undefined,
      data: { link: dados.link || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const destino = new URL(evento.notification.data?.link || "/", self.location.origin).href;
  evento.waitUntil(
    (async () => {
      const janelas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // Se o app já estiver aberto, leva essa janela para a tela da atualização.
      for (const janela of janelas) {
        if (new URL(janela.url).origin === self.location.origin && "focus" in janela) {
          await janela.focus();
          if ("navigate" in janela) await janela.navigate(destino);
          return;
        }
      }
      await self.clients.openWindow(destino);
    })(),
  );
});
