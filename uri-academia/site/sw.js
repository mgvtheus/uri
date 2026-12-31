// Faz o portal abrir e funcionar sem internet. A versão é trocada pelo construir.py.
const VERSAO = "7bd5f8b845";
const CASCA = "uri-" + VERSAO;
const ARQUIVOS = ["./", "index.html", "estilo.css", "config.js", "lingua.js", "dados.js", "dados-en.js", "fsrs.js", "som.js", "conta.js", "app.js", "dicas.js", "musica.js", "estudo.js", "arte.js", "jornada.js", "fase.js", "jogos.js", "cantos.js", "revamp.css", "titulo.woff2", "titulo-ko.woff2", "hanji.webp", "tigre.jpg", "hanja.js", "anuncio.js", "manifest.webmanifest", "privacidade.html",
  "icone-180.png", "icone-192.png", "icone-512.png", "icone-mascara-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CASCA)
    .then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("uri-") && k !== CASCA).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // Manchetes: tenta a rede primeiro e guarda a última versão.
  if (u.pathname.endsWith("/noticias.json")) {
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(CASCA).then(c => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request).then(r => r || Response.error())));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
