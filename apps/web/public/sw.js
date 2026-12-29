// App installabile (PRD cap. 9): senza rete mostra una pagina che lo spiega, al posto dell'errore del browser.
// Non tiene copie di altro: né le pagine, così un rilascio si vede subito, né i dati dell'API, che sono personali.
// Se cambiano offline.html o l'icona va aumentato il numero.
const COPIA = "effata-offline-1";
const FILE = ["/offline.html", "/icona-192.png"];

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(COPIA).then((copia) => copia.addAll(FILE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomi) => Promise.all(nomi.filter((nome) => nome !== COPIA).map((nome) => caches.delete(nome))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  const { request } = evento;
  const { origin, pathname } = new URL(request.url);
  if (request.mode === "navigate" && origin === self.location.origin && !pathname.startsWith("/api/")) {
    evento.respondWith(fetch(request).catch(() => caches.match("/offline.html")));
  }
});
