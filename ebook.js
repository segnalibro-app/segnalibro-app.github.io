/* ---------- Dentro l'ebook: titolo, copertina, capitoli e ricerca delle frasi ----------
   Il lavoro difficile lo fa foliate-js (licenza MIT), copiato nella cartella foliate/. */
let motore = null;
const caricaMotore = () => (motore = motore || Promise.all([import("./foliate/view.js"), import("./foliate/epubcfi.js"), import("./foliate/overlayer.js")])
  .then(([vista, CFI, o]) => ({ makeBook: vista.makeBook, CFI, Overlayer: o.Overlayer }))
  .catch((e) => { motore = null; throw e; }));

class NonLeggibile extends Error {}

async function apriEbook(file) {
  const inizio = new Uint8Array(await file.slice(0, 68).arrayBuffer());
  const lettere = (a, b) => String.fromCharCode(...inizio.slice(a, b));
  if (lettere(0, 4) === "%PDF") throw new NonLeggibile("I PDF per ora non li so aprire. Servono EPUB, MOBI o AZW3.");
  const zip = lettere(0, 2) === "PK", mobi = lettere(60, 68) === "BOOKMOBI";
  if (!zip && !mobi) throw new NonLeggibile("Questo file non è un ebook che conosco. Servono EPUB, MOBI o AZW3.");
  const { makeBook } = await caricaMotore();
  let libro;
  try { libro = await makeBook(file); }
  catch (e) { console.warn(e); throw new NonLeggibile("Questo ebook è rovinato o protetto da un lucchetto: non riesco ad aprirlo."); }
  if (!libro.sections || !libro.sections.length) throw new NonLeggibile("Questo ebook sembra vuoto.");
  return libro;
}

// Nei file titoli e nomi possono essere scritti in molti modi diversi
function parola(x) {
  if (!x) return "";
  if (typeof x === "string") return x.trim();
  if (Array.isArray(x)) return x.map(parola).filter(Boolean).join(", ");
  if (x.name) return parola(x.name);
  return parola(x.it || x.en || Object.values(x)[0]);
}
function linguaDi(x) {
  const l = parola(Array.isArray(x) ? x[0] : x).toLowerCase().split(/[-_]/)[0];
  if (Object.hasOwn(LINGUE, l)) return l;
  return { ita: "it", eng: "en", fre: "fr", fra: "fr", spa: "es", ger: "de", deu: "de", por: "pt", lat: "la", rus: "ru", jpn: "ja", chi: "zh", zho: "zh" }[l] || "altro";
}

/* ---------- Capitoli ---------- */
// Pagine che non sono capitoli veri: restano, ma in disparte
const MINORE = /^(copertina|cover|frontespizio|title ?page|titolo|indice|sommario|contents|table of contents|toc|copyright|colophon|crediti|credits|dedica|dedication|epigrafe|epigraph|ringraziamenti|acknowledge?ments?|bibliografia|bibliography|references|note|notes|endnotes|index|indice (analitico|dei nomi)|glossario|glossary|abbreviazioni|about the author|l.autore|il libro|also by|dello stesso autore|the full project gutenberg\W* license|landmarks)[\s.:]*$/i;
const PARTE = /^(parte|part|libro|book|sezione|section|volume|vol\.)\b/i;

async function capitoliDa(ebook) {
  const lista = [];
  const metti = async (voce, parte) => {
    if (!voce.href) return;
    let sez = -1;
    // negli AZW3 la risposta arriva dopo un attimo: va aspettata
    try { sez = (await ebook.resolveHref(voce.href))?.index ?? -1; } catch (e) { /* voce rotta */ }
    const titolo = parola(voce.label).replace(/\s+/g, " ") || "Senza titolo";
    if (sez >= 0) lista.push({ id: nuovoId("c") + lista.length, titolo: titolo.slice(0, 400), parte: parte.slice(0, 300), href: String(voce.href), sez, minore: MINORE.test(titolo) });
  };
  const giro = async (voci, parte) => {
    for (const v of voci) {
      const nome = parola(v.label).replace(/\s+/g, " ");
      // "Parte prima" contiene i capitoli veri: si entra dentro
      if (v.subitems?.length && (PARTE.test(nome) || voci.length === 1)) await giro(v.subitems, nome);
      else await metti(v, parte);
    }
  };
  await giro(ebook.toc || [], "");
  return lista;
}
// Se il file non ha un indice, si guardano i titoli dentro le pagine
async function capitoliDaiTitoli(ebook) {
  const lista = [];
  for (const [sez, s] of ebook.sections.entries()) {
    if (s.linear === "no" || !s.createDocument || lista.length >= 150) continue;
    try {
      const t = (await s.createDocument()).querySelector("h1, h2, h3");
      const titolo = t && t.textContent.replace(/\s+/g, " ").trim();
      if (titolo) lista.push({ id: nuovoId("c") + lista.length, titolo: titolo.slice(0, 200), parte: "", href: "", sez, minore: MINORE.test(titolo) });
    } catch (e) { /* pagina illeggibile: si salta */ }
  }
  return lista;
}

// In quale capitolo cade un punto del libro
function trovaCapitolo(capitoli, ebook, sez, punto) {
  let scelto = null;
  for (const c of capitoli) {
    if (c.sez < 0 || c.sez > sez) continue;
    if (c.sez < sez) { if (!scelto || c.sez >= scelto.sez) scelto = c; continue; }
    if (!c.href || !punto) { scelto = c; continue; }
    try {
      const segno = ebook.splitTOCHref(c.href)[1];
      const nodo = segno && ebook.getTOCFragment(punto.startContainer.ownerDocument, segno);
      if (!nodo || !nodo.nodeType || nodo.nodeType === 9) { scelto = c; continue; }
      // il capitolo vale se il suo inizio viene prima del punto
      const r = nodo.ownerDocument.createRange();
      r.setStartBefore(nodo.parentNode ? nodo : nodo.ownerDocument.body);
      if (r.compareBoundaryPoints(Range.START_TO_START, punto) <= 0) scelto = c;
    } catch (e) { scelto = c; }
  }
  return scelto;
}

/* ---------- Esame di un file appena scelto ---------- */
async function esaminaEbook(file) {
  const ebook = await apriEbook(file);
  const m = ebook.metadata || {};
  let capitoli = await capitoliDa(ebook);
  if (capitoli.filter((c) => !c.minore).length < 2) {
    const altri = await capitoliDaiTitoli(ebook);
    if (altri.length > capitoli.length) capitoli = altri;
  }
  let copertina = null;
  try { const c = await ebook.getCover?.(); if (c && c.size) copertina = await riduci(c); } catch (e) { /* senza copertina */ }
  // la pagina col titolo del libro non è un capitolo
  const nome = nudo(parola(m.title));
  if (nome) capitoli.forEach((c) => { if (nudo(c.titolo) === nome) c.minore = true; });
  const soggetti = [].concat(m.subject || []).map(parola);
  const e = senzaEdizione(parola(m.title) || file.name.replace(/\.[a-z0-9]+$/i, "").replace(/_/g, " "));
  return {
    ebook, capitoli, copertina, impronta: await improntaFile(file),
    titolo: e.titolo, autore: parola(m.author), lingua: m.language ? linguaDi(m.language) : e.lingua || linguaDi(m.language), genere: indovinaGenere(soggetti)
  };
}
function chiudiEbook(ebook) { try { ebook?.destroy?.(); } catch (e) { /* già chiuso */ } }

/* ---------- Attacca un ebook a un libro ----------
   Se il libro aveva già capitoli scritti a mano, gli appunti passano a quelli nuovi. */
async function attaccaEbook(libro, file, esame) {
  const stesso = libro.impronta && libro.impronta === esame.impronta;
  await salvaFile(libro, file, esame.impronta);
  if (!stesso) {
    const vecchi = libro.capitoli, nuovi = esame.capitoli, veri = nuovi.filter((c) => !c.minore);
    const passa = new Map();
    vecchi.filter((c) => !c.minore).forEach((c, i) => {
      const uguale = nuovi.find((n) => semplice(n.titolo) === semplice(c.titolo));
      const scelto = uguale || (nuovi.length ? veri[i] : c);
      passa.set(c.id, scelto ? scelto.id : "");
    });
    if (nuovi.length) libro.capitoli = nuovi;
    const suoi = appuntiDi(libro.id), riassunti = new Set();
    suoi.forEach((a) => {
      if (nuovi.length && a.capitolo) a.capitolo = passa.get(a.capitolo) || "";
      a.cfi = "";
      a.sez = -1;
      a.ordine = 0;
      // un capitolo può avere un solo riassunto: se due finiscono insieme, il secondo diventa una nota
      if (a.tipo === "riassunto") { if (riassunti.has(a.capitolo)) a.tipo = "nota"; riassunti.add(a.capitolo); }
    });
    libro.posizione = "";
    await salvaAppunti(suoi);
  }
  await salvaLibro(libro);
  const daCercare = appuntiDi(libro.id).filter((a) => a.tipo === "sottolineatura" && !a.cfi);
  if (daCercare.length) await collocaFrasi(libro, daCercare, esame.ebook);
}

/* ---------- Ritrova le frasi nel testo ----------
   Trascrivendo o passando dal Kindle cambiano spazi, virgolette e trattini:
   si confronta una versione "nuda" del testo, ricordando da dove viene ogni lettera. */
const NUDA = /[\p{L}\p{N}]/u;
function nudo(testo) {
  let t = "";
  for (const c of testo.normalize("NFKC").toLowerCase()) if (NUDA.test(c)) t += c;
  return t;
}
function mappaTesto(doc) {
  const passo = doc.createTreeWalker(doc.body || doc.documentElement, NodeFilter.SHOW_TEXT, (n) =>
    n.parentElement?.closest("script, style, rt, rp") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  const nodi = [], posti = [];
  let testo = "";
  while (passo.nextNode()) {
    const n = passo.currentNode, v = n.nodeValue;
    const quale = nodi.push(n) - 1;
    for (let i = 0; i < v.length;) {
      const c = String.fromCodePoint(v.codePointAt(i));
      const p = c.normalize("NFKC").toLowerCase();
      for (const x of p) if (NUDA.test(x)) { testo += x; for (let k = 0; k < x.length; k++) posti.push(quale, i); }
      i += c.length;
    }
  }
  const punto = (k) => ({ nodo: nodi[posti[k * 2]], a: posti[k * 2 + 1] });
  return {
    testo,
    tratto(da, a) {   // dalla lettera "da" alla lettera "a" compresa
      const p = punto(da), q = punto(a), r = doc.createRange();
      r.setStart(p.nodo, p.a);
      r.setEnd(q.nodo, Math.min(q.nodo.nodeValue.length, q.a + String.fromCodePoint(q.nodo.nodeValue.codePointAt(q.a)).length));
      return r;
    }
  };
}
function cercaFrase(testo, frase) {
  if (frase.length < 4) return null;
  const i = testo.indexOf(frase);
  if (i >= 0) return [i, i + frase.length - 1];
  if (frase.length < 60) return null;
  // una parola diversa in mezzo (per esempio una nota a piè di pagina): bastano inizio e fine
  const testa = frase.slice(0, 26), coda = frase.slice(-26);
  for (let t = testo.indexOf(testa); t >= 0; t = testo.indexOf(testa, t + 1)) {
    const c = testo.indexOf(coda, t + testa.length);
    if (c >= 0 && Math.abs(c + coda.length - t - frase.length) < Math.max(40, frase.length * .15)) return [t, c + coda.length - 1];
  }
  return null;
}

// Dà a ogni sottolineatura capitolo, posizione e colore nel lettore. Restituisce quante ne ha trovate
async function collocaFrasi(libro, lista, ebook, avanti = () => {}) {
  const { CFI } = await caricaMotore();
  const mancano = new Map(lista.map((a) => [a, nudo(a.testo)]));
  const cambiati = [];
  for (const [sez, s] of ebook.sections.entries()) {
    if (!mancano.size) break;
    if (!s.createDocument) continue;
    avanti((sez + 1) / ebook.sections.length);
    let doc;
    try { doc = await s.createDocument(); } catch (e) { continue; }
    if (!doc || !(doc.body || doc.documentElement)) continue;
    const mappa = mappaTesto(doc);
    for (const [a, frase] of [...mancano]) {
      const t = cercaFrase(mappa.testo, frase);
      if (!t) continue;
      const r = mappa.tratto(...t);
      a.cfi = CFI.joinIndir(s.cfi ?? CFI.fake.fromIndex(sez), CFI.fromRange(r));
      a.sez = sez;
      a.ordine = (sez + 1) * 1e7 + t[0];
      const c = trovaCapitolo(libro.capitoli, ebook, sez, r);
      if (c) a.capitolo = c.id;
      a.daSistemare = false;
      cambiati.push(a);
      mancano.delete(a);
    }
    await new Promise((ok) => setTimeout(ok));   // lascia respirare lo schermo
  }
  for (const a of mancano.keys()) if (!a.capitolo) { a.daSistemare = true; cambiati.push(a); }
  await salvaAppunti(cambiati);
  return lista.length - mancano.size;
}
