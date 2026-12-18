/* ---------- L'archivio: tutto resta nel telefono ----------
   REGOLA PERMANENTE: non mostrare mai l'email dell'utente nell'interfaccia.
   Le impostazioni stanno in un cassetto piccolo (localStorage), libri, appunti,
   copertine ed ebook in uno grande (IndexedDB), che regge anche file pesanti. */

function pulito(testo) {   // ogni testo che arriva da fuori passa da qui prima di andare a schermo
  return String(testo ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function giorno(d = new Date()) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
const dataBella = (g) => g ? new Date(g.slice(0, 10) + "T12:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" }) : "";
const nuovoId = (p) => p + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
const quanti = (n, uno, tanti) => n + " " + (n === 1 ? uno : tanti);

// Toglie accenti, maiuscole e punteggiatura: serve per confrontare titoli e cercare
function semplice(testo) {
  return String(testo ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
function impronta(testo) {
  let h = 5381;
  for (let i = 0; i < testo.length; i++) h = ((h << 5) + h + testo.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

const LINGUE = { it: "Italiano", en: "Inglese", fr: "Francese", es: "Spagnolo", de: "Tedesco", pt: "Portoghese", la: "Latino", ru: "Russo", ja: "Giapponese", zh: "Cinese", altro: "Altra lingua" };
const STATI = { lettura: "Sto leggendo", leggere: "Da leggere", finito: "Finiti" };
const COLORI = [
  { nome: "Giallo", colore: "#ffd21f" }, { nome: "Rosa", colore: "#ff5fa8" },
  { nome: "Turchese", colore: "#1fd1c1" }, { nome: "Viola", colore: "#a06bff" }
];

/* ---------- Impostazioni ---------- */
const CHIAVE = "segnalibro:stato";
const STATO_VUOTO = () => ({
  tema: "auto", vibra: true, sveglio: true, ultimaCopia: "", benvenuto: false, filtro: "lettura",
  abbinamenti: {}, giorni: [],
  lettore: { corpo: 112, carattere: "libro", interlinea: 1.6, margini: 8, tema: "auto", scorri: false }
});
let stato = STATO_VUOTO();
try { stato = controllaStato(JSON.parse(localStorage.getItem(CHIAVE)) || {}); } catch (e) { /* illeggibile: si riparte */ }
function salvaStato() {
  try { localStorage.setItem(CHIAVE, JSON.stringify(stato)); } catch (e) { annuncia("Memoria piena: fai una copia dei tuoi dati"); }
}
function controllaStato(s) {
  const n = STATO_VUOTO(), l = (s && s.lettore) || {};
  if (["auto", "chiaro", "scuro"].includes(s.tema)) n.tema = s.tema;
  ["vibra", "sveglio", "benvenuto"].forEach((k) => { if (typeof s[k] === "boolean") n[k] = s[k]; });
  if (/^\d{4}-\d\d-\d\d$/.test(s.ultimaCopia)) n.ultimaCopia = s.ultimaCopia;
  if (Object.hasOwn(STATI, s.filtro)) n.filtro = s.filtro;
  if (s.abbinamenti && typeof s.abbinamenti === "object") {
    Object.entries(s.abbinamenti).slice(0, 2000).forEach(([k, v]) => { if (typeof v === "string") n.abbinamenti[k.slice(0, 400)] = v; });
  }
  if (Array.isArray(s.giorni)) n.giorni = [...new Set(s.giorni.filter((g) => /^\d{4}-\d\d-\d\d$/.test(g)))].sort().slice(-400);
  const tra = (v, a, b, se) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : se;
  n.lettore.corpo = tra(l.corpo, 70, 240, 112);
  n.lettore.interlinea = tra(l.interlinea, 1.2, 2.2, 1.6);
  n.lettore.margini = tra(l.margini, 3, 16, 8);
  if (["libro", "semplice", "originale"].includes(l.carattere)) n.lettore.carattere = l.carattere;
  if (["auto", "chiaro", "carta", "notte", "spettro"].includes(l.tema)) n.lettore.tema = l.tema;
  n.lettore.scorri = l.scorri === true;
  return n;
}

/* ---------- I giorni in cui hai letto: servono per la serie ---------- */
function segnaGiorno() {
  const oggi = giorno();
  if (stato.giorni.includes(oggi)) return;
  stato.giorni = [...stato.giorni, oggi].slice(-400);
  salvaStato();
}
// Quanti giorni di fila, fino a oggi (o a ieri, se oggi non hai ancora letto)
function serieGiorni() {
  const fatti = new Set(stato.giorni), d = new Date();
  if (!fatti.has(giorno(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (fatti.has(giorno(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// "Volere troppo e ottenerlo (Italian Edition)" -> titolo pulito e lingua
const EDIZIONI = { italian: "it", english: "en", french: "fr", spanish: "es", german: "de", portuguese: "pt" };
function senzaEdizione(titolo) {
  const e = String(titolo || "").match(/\s*[([]\s*(\w+) edition\s*[)\]]\s*$/i);
  return e ? { titolo: titolo.slice(0, e.index).trim(), lingua: EDIZIONI[e[1].toLowerCase()] || "" } : { titolo: String(titolo || ""), lingua: "" };
}

/* ---------- Archivio grande ---------- */
let LIBRI = [];
let APPUNTI = [];
let archivio = null;
const CASSETTI = ["libri", "appunti", "copertine", "file"];

function apriArchivio() {
  return new Promise((ok, no) => {
    const r = indexedDB.open("segnalibro", 1);
    r.onupgradeneeded = () => CASSETTI.forEach((n) => r.result.createObjectStore(n, { keyPath: "id" }));
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
// Un'operazione su uno o più cassetti: o riesce tutta, o non cambia nulla
function operazione(nomi, modo, azione) {
  return new Promise((ok, no) => {
    if (!archivio) return no(new Error("archivio chiuso"));
    const t = archivio.transaction(nomi, modo);
    const r = azione((n) => t.objectStore(n));
    t.oncomplete = () => ok(r && "result" in r ? r.result : undefined);
    t.onerror = t.onabort = () => no(t.error || new Error("operazione annullata"));
  });
}
async function caricaTutto() {
  archivio = await apriArchivio();
  LIBRI = await operazione(["libri"], "readonly", (c) => c("libri").getAll());
  APPUNTI = await operazione(["appunti"], "readonly", (c) => c("appunti").getAll());
  // sistemazioni per i libri aggiunti con le versioni precedenti
  const ritoccati = LIBRI.filter((l) => {
    let cambiato = false;
    const e = senzaEdizione(l.titolo);
    if (e.titolo && e.titolo !== l.titolo) { l.titolo = e.titolo; cambiato = true; }
    if (l.catturato && !l.preso) { l.preso = presoDi(l); cambiato = true; }
    return cambiato;
  });
  if (ritoccati.length) await operazione(["libri"], "readwrite", (c) => ritoccati.forEach((l) => c("libri").put(l))).catch(() => {});
}

/* ---------- Libri ---------- */
const libroDi = (id) => LIBRI.find((l) => l.id === id);
function libroVuoto() {
  return {
    id: nuovoId("l"), titolo: "", autore: "", lingua: "it", genere: "altro", stato: "leggere", voto: 0,
    aggiunto: giorno(), iniziato: "", finito: "", capitoli: [], avanzamento: 0, posizione: "", compagno: 0,
    catturato: false, preso: 0, copertina: 0, impronta: "", festeggiati: [], scartati: [], ultimo: Date.now()
  };
}
async function salvaLibro(libro) {
  await operazione(["libri"], "readwrite", (c) => c("libri").put(libro));
  const i = LIBRI.findIndex((l) => l.id === libro.id);
  if (i < 0) LIBRI.push(libro); else LIBRI[i] = libro;
}
async function cancellaLibro(id) {
  const suoi = APPUNTI.filter((a) => a.libro === id);
  await operazione(CASSETTI, "readwrite", (c) => {
    ["libri", "copertine", "file"].forEach((n) => c(n).delete(id));
    suoi.forEach((a) => c("appunti").delete(a.id));
  });
  LIBRI = LIBRI.filter((l) => l.id !== id);
  APPUNTI = APPUNTI.filter((a) => a.libro !== id);
  Object.keys(stato.abbinamenti).forEach((k) => { if (stato.abbinamenti[k] === id) delete stato.abbinamenti[k]; });
  salvaStato();
  dimenticaCopertina(id);
}
function cambiaStato(libro, nuovo) {
  libro.stato = nuovo;
  if (nuovo !== "leggere" && !libro.iniziato) libro.iniziato = giorno();
  if (nuovo === "finito") { if (!libro.finito) libro.finito = giorno(); libro.avanzamento = 1; }
  else libro.finito = "";
}

/* ---------- Appunti ----------
   tipo: "sottolineatura", "nota" oppure "riassunto" (uno per capitolo).
   capitolo: l'id del capitolo, oppure "" se vale per tutto il libro. */
const appuntiDi = (libro) => APPUNTI.filter((a) => a.libro === libro);
function appuntoNuovo(dati) {
  return {
    id: nuovoId("a"), libro: "", capitolo: "", tipo: "nota", testo: "", commento: "", colore: 0, cfi: "", sez: -1,
    ordine: 0, preferito: false, origine: "mano", daSistemare: false, pagina: 0, da: 0, a: 0, impronta: "", data: new Date().toISOString(), ...dati
  };
}
async function salvaAppunti(lista) {
  if (!lista.length) return;
  await operazione(["appunti"], "readwrite", (c) => { lista.forEach((a) => c("appunti").put(a)); });
  const mappa = new Map(APPUNTI.map((a) => [a.id, a]));
  lista.forEach((a) => mappa.set(a.id, a));
  APPUNTI = [...mappa.values()];
}
async function cancellaAppunto(id) {
  const a = APPUNTI.find((x) => x.id === id);
  if (!a) return;
  await operazione(["appunti"], "readwrite", (c) => c("appunti").delete(id));
  APPUNTI = APPUNTI.filter((x) => x.id !== id);
  // una sottolineatura del Kindle cancellata non deve tornare alla prossima importazione
  const libro = libroDi(a.libro);
  if (libro && a.impronta) { libro.scartati = [...(libro.scartati || []), a.impronta]; await salvaLibro(libro); }
}
// Nell'ordine del libro: prima quelli con una posizione, poi per data
function inOrdine(lista) {
  return lista.slice().sort((x, y) => (x.ordine || x.da || 1e12) - (y.ordine || y.da || 1e12) || x.data.localeCompare(y.data));
}

/* ---------- Copertine ---------- */
const VISTE = new Map();   // id del libro -> indirizzo temporaneo dell'immagine
function dimenticaCopertina(id) {
  if (VISTE.has(id)) { URL.revokeObjectURL(VISTE.get(id)); VISTE.delete(id); }
}
async function salvaCopertina(libro, blob) {
  const dati = await blob.arrayBuffer();
  await operazione(["copertine"], "readwrite", (c) => c("copertine").put({ id: libro.id, dati, tipo: "image/jpeg" }));
  dimenticaCopertina(libro.id);
  libro.copertina = Date.now();
}
async function togliCopertina(libro) {
  await operazione(["copertine"], "readwrite", (c) => c("copertine").delete(libro.id));
  dimenticaCopertina(libro.id);
  libro.copertina = 0;
}
async function indirizzoCopertina(id) {
  if (VISTE.has(id)) return VISTE.get(id);
  const c = await operazione(["copertine"], "readonly", (x) => x("copertine").get(id));
  if (!c) return "";
  if (!VISTE.has(id)) VISTE.set(id, URL.createObjectURL(new Blob([c.dati], { type: "image/jpeg" })));
  return VISTE.get(id);
}
// Rimpicciolisce qualsiasi immagine: una copertina non deve pesare come una foto
async function riduci(blob, lato = 900) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scala = Math.min(1, lato / Math.max(img.naturalWidth, img.naturalHeight));
    const tela = document.createElement("canvas");
    tela.width = Math.max(1, Math.round(img.naturalWidth * scala));
    tela.height = Math.max(1, Math.round(img.naturalHeight * scala));
    const c = tela.getContext("2d");
    c.fillStyle = "#fff";
    c.fillRect(0, 0, tela.width, tela.height);
    c.drawImage(img, 0, 0, tela.width, tela.height);
    return await new Promise((ok, no) => tela.toBlob((b) => b ? ok(b) : no(new Error("immagine non leggibile")), "image/jpeg", .85));
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- File degli ebook ---------- */
async function salvaFile(libro, file, segno) {
  // si copia il contenuto: se il file originale viene spostato o cancellato, il libro resta
  const dati = await file.arrayBuffer();
  await operazione(["file"], "readwrite", (c) => c("file").put({ id: libro.id, nome: file.name, dati }));
  libro.impronta = segno;
  CON_FILE.add(libro.id);
}
const CON_FILE = new Set();   // i libri che hanno l'ebook in questo telefono
async function caricaElencoFile() {
  CON_FILE.clear();
  (await operazione(["file"], "readonly", (c) => c("file").getAllKeys())).forEach((id) => CON_FILE.add(id));
}
async function fileDi(id) {
  const f = await operazione(["file"], "readonly", (c) => c("file").get(id));
  return f ? new File([f.dati], f.nome) : null;
}
async function togliFile(id) {
  await operazione(["file"], "readwrite", (c) => c("file").delete(id));
  CON_FILE.delete(id);
}
async function improntaFile(file) {
  const pezzo = await file.slice(0, 1 << 20).arrayBuffer();
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", pezzo));
  return file.size + "-" + [...h.slice(0, 10)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/* ---------- Copia di sicurezza ---------- */
const aTesto = (blob) => new Promise((ok, no) => {
  const l = new FileReader();
  l.onload = () => ok(l.result);
  l.onerror = () => no(l.error);
  l.readAsDataURL(blob);
});
function scarica(blob, nome) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}
async function creaCopia() {
  const copertine = {};
  for (const c of await operazione(["copertine"], "readonly", (x) => x("copertine").getAll())) {
    copertine[c.id] = await aTesto(new Blob([c.dati], { type: "image/jpeg" }));
  }
  return new Blob([JSON.stringify({ app: "segnalibro", versione: 1, fatta: giorno(), stato, libri: LIBRI, appunti: APPUNTI, copertine })], { type: "application/json" });
}

// Un file può essere rovinato o scritto da altri: si tengono solo i campi conosciuti, del tipo giusto
const ID = /^[a-z]-[a-z0-9-]{1,60}$/;
const taglia = (t, max) => typeof t === "string" ? t.slice(0, max) : "";
const numero = (n, min, max) => Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
const dataOk = (d) => /^\d{4}-\d\d-\d\d$/.test(d) ? d : "";
function controllaLibro(l) {
  if (!l || !ID.test(l.id) || typeof l.titolo !== "string") return null;
  return {
    ...libroVuoto(), id: l.id, titolo: taglia(l.titolo, 400), autore: taglia(l.autore, 300),
    lingua: Object.hasOwn(LINGUE, l.lingua) ? l.lingua : "altro",
    genere: Object.hasOwn(GENERI, l.genere) ? l.genere : "altro",
    stato: Object.hasOwn(STATI, l.stato) ? l.stato : "leggere",
    voto: Math.round(numero(l.voto, 0, 5)), aggiunto: dataOk(l.aggiunto) || giorno(), iniziato: dataOk(l.iniziato), finito: dataOk(l.finito),
    capitoli: (Array.isArray(l.capitoli) ? l.capitoli : []).slice(0, 1000).filter((c) => c && ID.test(c.id)).map((c) => ({
      id: c.id, titolo: taglia(c.titolo, 400), parte: taglia(c.parte, 300), href: taglia(c.href, 1000), sez: Number.isInteger(c.sez) ? c.sez : -1, minore: c.minore === true
    })),
    avanzamento: numero(l.avanzamento, 0, 1), posizione: taglia(l.posizione, 2000),
    compagno: Object.hasOwn(POKEMON, l.compagno) ? Number(l.compagno) : 0, catturato: l.catturato === true,
    preso: l.catturato === true && Object.hasOwn(POKEMON, l.preso) ? Number(l.preso) : 0,
    copertina: numero(l.copertina, 0, 1e15), impronta: taglia(l.impronta, 80),
    festeggiati: (Array.isArray(l.festeggiati) ? l.festeggiati : []).filter((x) => typeof x === "string" && x.length < 70),
    scartati: (Array.isArray(l.scartati) ? l.scartati : []).filter((x) => typeof x === "string" && x.length < 70),
    ultimo: numero(l.ultimo, 0, 1e15)
  };
}
function controllaAppunto(a) {
  if (!a || !/^[a-z]-[\w:-]{1,140}$/.test(a.id) || !ID.test(a.libro)) return null;
  if (!["sottolineatura", "nota", "riassunto"].includes(a.tipo) || typeof a.testo !== "string") return null;
  return appuntoNuovo({
    id: a.id, libro: a.libro, capitolo: ID.test(a.capitolo) ? a.capitolo : "", tipo: a.tipo, testo: taglia(a.testo, 200000), commento: taglia(a.commento, 50000),
    colore: Math.round(numero(a.colore, 0, 3)), cfi: taglia(a.cfi, 2000), sez: Number.isInteger(a.sez) ? a.sez : -1, ordine: numero(a.ordine, 0, 1e15),
    preferito: a.preferito === true, origine: ["mano", "lettore", "kindle"].includes(a.origine) ? a.origine : "mano", daSistemare: a.daSistemare === true,
    pagina: numero(a.pagina, 0, 1e7), da: numero(a.da, 0, 1e9), a: numero(a.a, 0, 1e9), impronta: taglia(a.impronta, 80),
    data: !Number.isNaN(Date.parse(a.data)) ? new Date(a.data).toISOString() : new Date().toISOString()
  });
}
function leggiCopia(dati) {
  if (!dati || dati.app !== "segnalibro" || !Array.isArray(dati.libri) || !Array.isArray(dati.appunti)) throw new Error("non è una copia");
  const libri = dati.libri.map(controllaLibro).filter(Boolean);
  const ids = new Set(libri.map((l) => l.id));
  const appunti = dati.appunti.map(controllaAppunto).filter((a) => a && ids.has(a.libro));
  const copertine = Object.entries(dati.copertine || {}).filter(([id, t]) => ids.has(id) && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(t));
  return { stato: controllaStato(dati.stato || {}), libri, appunti, copertine };
}
async function applicaCopia({ stato: nuovo, libri, appunti, copertine }) {
  const immagini = copertine.map(([id, t]) => {
    const b = atob(t.slice(t.indexOf(",") + 1));
    return { id, tipo: "image/jpeg", dati: Uint8Array.from(b, (x) => x.charCodeAt(0)).buffer };
  });
  const conCopertina = new Set(immagini.map((i) => i.id));
  libri.forEach((l) => { if (!conCopertina.has(l.id)) l.copertina = 0; });
  const ids = new Set(libri.map((l) => l.id));
  const orfani = [...CON_FILE].filter((id) => !ids.has(id));
  await operazione(CASSETTI, "readwrite", (c) => {
    ["libri", "appunti", "copertine"].forEach((n) => c(n).clear());
    libri.forEach((l) => c("libri").put(l));
    appunti.forEach((a) => c("appunti").put(a));
    immagini.forEach((i) => c("copertine").put(i));
    orfani.forEach((id) => c("file").delete(id));
  });
  [...VISTE.keys()].forEach(dimenticaCopertina);
  LIBRI = libri;
  APPUNTI = appunti;
  stato = nuovo;
  salvaStato();
  await caricaElencoFile();
}
async function svuotaTutto() {
  await operazione(CASSETTI, "readwrite", (c) => { CASSETTI.forEach((n) => c(n).clear()); });
  [...VISTE.keys()].forEach(dimenticaCopertina);
  LIBRI = [];
  APPUNTI = [];
  CON_FILE.clear();
  stato = STATO_VUOTO();
  salvaStato();
}
