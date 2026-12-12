/* ALVo — service worker da versao iPhone (PWA), app 1.17.
   Cache-first do app shell: depois da primeira abertura (com internet,
   em endereco HTTPS), o ALVo abre offline pela tela inicial.
   Ao lancar versao nova, troque o numero da versao abaixo (e o
   APP_VERSION no index.html): o cache novo entra e o antigo e apagado
   na ativacao; basta fechar e reabrir o app para atualizar. Os dados
   (localStorage) nao sao tocados. */
const APP_VERSION = "1.17";
const CACHE_NAME = "alvo-iphone-v1.17.1"; /* app 1.17 final (responsivo): cache novo p/ atualizar no aparelho */
const APP_SHELL = [
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((name) => name !== CACHE_NAME)
             .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; /* Maps etc.: rede normal */
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached; /* cache-first */
      return fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => {
        /* offline e sem cache da pagina pedida: abre o app guardado */
        if (request.mode === "navigate") return caches.match("./index.html");
        throw new Error("offline");
      });
    })
  );
});
