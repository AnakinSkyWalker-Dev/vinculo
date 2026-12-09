/**
 * Service Worker do Vínculo.
 *
 * Estratégia:
 *  - Navegações: rede primeiro, com fallback para a página em cache quando
 *    offline (a equipe da APAE precisa consultar cadastros mesmo com internet
 *    instável). Se não houver cache, mostra a página offline.
 *  - Estáticos com hash (/_next/static): cache primeiro. O nome do arquivo
 *    muda a cada build, então a versão em cache nunca é a errada.
 *  - Estáticos sem hash (manifesto, marca, ícones): stale-while-revalidate.
 *    Servem a versão em cache na hora e atualizam em segundo plano, para que
 *    um deploy novo chegue aos aparelhos sem travar a abertura do app.
 *
 * Não cacheia respostas de API nem páginas autenticadas de forma agressiva:
 * dados administrativos devem ser sempre validados no servidor.
 *
 * Ao atualizar a versão (`VERSAO`), o cache antigo é descartado na ativação.
 */

const VERSAO = "vinculo-v3";
const CACHE_ESTATICO = `${VERSAO}-estatico`;
const CACHE_PAGINAS = `${VERSAO}-paginas`;

/** Quantidade máxima de arquivos estáticos guardados (evita crescimento). */
const LIMITE_ESTATICOS = 120;

/**
 * Rotas que podem ficar em cache para uso offline.
 *
 * Apenas telas públicas: o HTML das rotas autenticadas traz nome, condicao e
 * contato de pessoas atendidas e ficaria legível no aparelho de quem saiu do
 * sistema (e de quem pegar o celular depois). Por isso, a navegacao
 * autenticada nunca e cacheada — em caso de queda de internet, a pessoa ve a
 * pagina offline em vez de dados de terceiros.
 */
const ROTAS_CACHEAVEIS = ["/", "/login", "/offline"];

const ASSETS_ESTATICOS = [
  "/manifest.webmanifest",
  "/brand/vinculo-mark.svg",
  "/brand/vinculo-logo-horizontal.svg",
  "/brand/vinculo-icone-192.png",
  "/brand/vinculo-icone-512.png",
  "/offline",
];

/** Remove os itens mais antigos quando o cache ultrapassa o limite. */
async function podarCache(nome, limite) {
  const cache = await caches.open(nome);
  const chaves = await cache.keys();
  if (chaves.length <= limite) return;
  for (const chave of chaves.slice(0, chaves.length - limite)) {
    await cache.delete(chave);
  }
}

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

  // Estaticos com hash: cache primeiro (o nome do arquivo ja versiona).
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(requisicao).then((cacheado) => {
        if (cacheado) return cacheado;
        return fetch(requisicao).then((resposta) => {
          if (resposta && resposta.ok) {
            const copia = resposta.clone();
            caches
              .open(CACHE_ESTATICO)
              .then((cache) => cache.put(requisicao, copia))
              .then(() => podarCache(CACHE_ESTATICO, LIMITE_ESTATICOS));
          }
          return resposta;
        });
      }),
    );
    return;
  }

  // Estaticos sem hash: servir do cache e atualizar em segundo plano.
  if (
    url.pathname.startsWith("/brand/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/icon.png"
  ) {
    event.respondWith(
      caches.match(requisicao).then((cacheado) => {
        const rede = fetch(requisicao)
          .then((resposta) => {
            if (resposta && resposta.ok) {
              const copia = resposta.clone();
              caches
                .open(CACHE_ESTATICO)
                .then((cache) => cache.put(requisicao, copia))
                .then(() => podarCache(CACHE_ESTATICO, LIMITE_ESTATICOS));
            }
            return resposta;
          })
          .catch(() => cacheado);
        return cacheado || rede;
      }),
    );
    return;
  }

  // Navegacoes: rede primeiro com fallback offline.
  if (requisicao.mode === "navigate") {
    event.respondWith(
      fetch(requisicao)
        .then((resposta) => {
          // So telas publicas entram no cache de paginas.
          if (resposta.ok && ROTAS_CACHEAVEIS.includes(url.pathname)) {
            const copia = resposta.clone();
            caches.open(CACHE_PAGINAS).then((cache) => cache.put(requisicao, copia));
          }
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

/**
 * A pagina avisa o service worker quando a pessoa usuaria sai do sistema:
 * o cache e limpo na hora, para que nenhuma tela fique disponivel no
 * aparelho depois do logout.
 */
self.addEventListener("message", (event) => {
  if (event.data?.type === "limpar-cache") {
    event.waitUntil(caches.delete(CACHE_PAGINAS));
  }
});
