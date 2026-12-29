// Mascotitas sin conexión (29/12/2026): guarda la página en el celu para abrirla aunque la compu esté apagada o no haya internet.
// Sirve igual para la de casa (https://<IP de la PC>:8131) y la de internet (github.io). Siempre prueba primero la versión
// nueva (así los cambios se ven al toque); si en 3 segundos no contesta nadie, usa la guardada.
// Lo de /api/ (charla con gemma4, sincro, música de la compu) nunca se guarda: sin compu la página usa sus reglas.
const CAJA = "mascotitas-v1";
const BASE = new URL("./", self.location).pathname;
const ARCHIVOS = ["", "index.html", "iconos.js", "tsuki-ia.js", "tsuki-ia-pesos.json", "radio-mini.js", "youtube-mini.js", "sincro.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CAJA).then(c => Promise.all(ARCHIVOS.map(f => c.add(BASE + f).catch(() => {}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

function conTiempo(req, ms) {
  const corte = new AbortController(), t = setTimeout(() => corte.abort(), ms);
  return fetch(req, { signal: corte.signal }).finally(() => clearTimeout(t));
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  // three.js y sus agregados (para la Suki 3D): una vez bajados, quedan
  if (u.hostname === "cdn.jsdelivr.net") {
    e.respondWith(caches.match(req).then(g => g || fetch(req).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(CAJA).then(c => c.put(req, copia)); }
      return r;
    })));
    return;
  }
  if (u.origin !== location.origin || !u.pathname.startsWith(BASE) || u.pathname.includes("/api/")) return;
  e.respondWith(conTiempo(req, 3000).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(CAJA).then(c => c.put(req.mode === "navigate" ? BASE + "index.html" : req, copia)); }
    return r;
  }).catch(async () => {
    const c = await caches.open(CAJA);
    return (await c.match(req, { ignoreSearch: true })) ||
      (req.mode === "navigate" ? await c.match(BASE + "index.html") : undefined) ||
      new Response("", { status: 504 });
  }));
});
