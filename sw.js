/* Fa funzionare l'app senza internet e la apre subito.
   IMPORTANTE: a ogni modifica dei file aumentare il numero di COPIA,
   altrimenti il telefono continua a usare la versione vecchia. */
const COPIA = "segnalibro-v1";
const FIGURE = "segnalibro-figure";   // le immagini dei personaggi: restano anche quando l'app si aggiorna
const FILE = [
  "./", "index.html", "style.css", "manifest.json", "titoli.ttf", "icona-192.png", "icona-512.png", "icona-piena-512.png",
  "pokemon.js", "dati.js", "animazioni.js", "ebook.js", "copertine.js", "libreria.js", "libro.js", "kindle.js", "lettore.js", "appunti.js", "app.js",
  "foliate/view.js", "foliate/epub.js", "foliate/epubcfi.js", "foliate/mobi.js", "foliate/paginator.js", "foliate/fixed-layout.js", "foliate/overlayer.js",
  "foliate/progress.js", "foliate/search.js", "foliate/text-walker.js", "foliate/vendor/zip.js", "foliate/vendor/fflate.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(COPIA).then((c) => c.addAll(FILE.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  // cancella solo le vecchie copie di QUESTA app
  e.waitUntil(caches.keys()
    .then((nomi) => Promise.all(nomi.filter((n) => n.startsWith("segnalibro-") && n !== COPIA && n !== FIGURE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  if (r.url.startsWith("https://raw.githubusercontent.com/PokeAPI/")) return e.respondWith(conCopia(r, FIGURE));
  if (r.url.startsWith(self.registration.scope)) e.respondWith(conCopia(r, COPIA));
});
// Prima la copia nel telefono, poi internet
async function conCopia(richiesta, nome) {
  const c = await caches.open(nome);
  const gia = await c.match(richiesta, { ignoreSearch: true });
  if (gia) return gia;
  const risposta = await fetch(richiesta);
  if (risposta.ok && nome === FIGURE) c.put(richiesta, risposta.clone()).catch(() => {});
  return risposta;
}
