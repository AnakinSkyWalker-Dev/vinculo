/**
 * Service Worker do Vínculo.
 *
 * Estratégia:
 *  - Navegações: rede primeiro, com fallback para a página em cache quando
 *    offline (a equipe da APAE precisa consultar cadastros mesmo com internet
 *    instável). Se não houver cache, mostra a página offline.
 *  - Estáticos (/_next/static, /brand, ícones): cache primeiro, pois mudam
 *    apenas a cada novo deploy.
 *
 * Não cacheia respostas de API nem páginas autenticadas de forma agressiva:
 * dados administrativos devem ser sempre validados no servidor.
 */

const VERSAO = "vinculo-v1";
const CACHE_ESTATICO = `${VERSAO}-estatico`;
const CACHE_PAGINAS = `${VERSAO}-paginas`;

const ASSETS_ESTATICOS = [
  "/manifest.webmanifest",
  "/brand/vinculo-mark.svg",
  "/brand/vinculo-logo-horizontal.svg",
  "/brand/vinculo-icone-192.png",
  "/brand/vinculo-icone-512.png",
  "/offline",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_ESTATICO)
      .then((cache) => cache.addAll(ASSETS_ESTATICOS).catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((chaves) =>
        Promise.all(
          chaves
            .filter((chave) => !chave.startsWith(VERSAO))
            .map((chave) => caches.delete(chave)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const requisicao = event.request;

  if (requisicao.method !== "GET") return;

  const url = new URL(requisicao.url);
  if (url.origin !== self.location.origin) return;

  // Estaticos: cache primeiro.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/brand/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/icon.png"
  ) {
    event.respondWith(
      caches.match(requisicao).then((cacheado) => {
        if (cacheado) return cacheado;
        return fetch(requisicao).then((resposta) => {
          const copia = resposta.clone();
          caches.open(CACHE_ESTATICO).then((cache) => cache.put(requisicao, copia));
          return resposta;
        });
      }),
    );
    return;
  }

  // Navegacoes: rede primeiro com fallback offline.
  if (requisicao.mode === "navigate") {
    event.respondWith(
      fetch(requisicao)
        .then((resposta) => {
          const copia = resposta.clone();
          caches.open(CACHE_PAGINAS).then((cache) => cache.put(requisicao, copia));
          return resposta;
        })
        .catch(async () => {
          const cacheado = await caches.match(requisicao);
          if (cacheado) return cacheado;
          const offline = await caches.match("/offline");
          if (offline) return offline;
          return new Response(
            "<!doctype html><html lang='pt-BR'><meta charset='utf-8'><title>Vínculo — offline</title>" +
              "<body style='font-family:system-ui;padding:2rem;text-align:center'>" +
              "<h1>Sem conexao</h1><p>Voce esta offline. Reabra a pagina quando a internet voltar.</p>" +
              "</body></html>",
            { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 503 },
          );
        }),
    );
  }
});
