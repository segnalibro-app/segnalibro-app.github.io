/* ---------- Sottolineature dal Kindle ----------
   Il Kindle le scrive tutte in "documents/My Clippings.txt": blocchi separati da ========== */
const MESI = {
  gennaio: 1, febbraio: 2, marzo: 3, aprile: 4, maggio: 5, giugno: 6, luglio: 7, agosto: 8, settembre: 9, ottobre: 10, novembre: 11, dicembre: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12
};
function dataKindle(testo) {
  const t = testo.toLowerCase();
  const mese = Object.keys(MESI).find((m) => new RegExp("\\b" + m + "\\b").test(t));
  const anno = t.match(/\b(20\d\d)\b/), ora = t.match(/(\d{1,2})[:.](\d\d)(?:[:.](\d\d))?\s*(am|pm)?/);
  const g = mese && (t.match(new RegExp("\\b(\\d{1,2})\\s+" + mese)) || t.match(new RegExp(mese + "\\s+(\\d{1,2})\\b")));
  if (!mese || !anno || !g) return null;
  let h = ora ? Number(ora[1]) : 12;
  if (ora && ora[4] === "pm" && h < 12) h += 12;
  if (ora && ora[4] === "am" && h === 12) h = 0;
  const d = new Date(Number(anno[1]), MESI[mese] - 1, Number(g[1]), h, ora ? Number(ora[2]) : 0, ora && ora[3] ? Number(ora[3]) : 0);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// Restituisce [{ chiave, titolo, autore, frasi: [{ testo, commento, pagina, da, a, data, impronta }] }]
function leggiKindle(testo) {
  const libri = new Map();
  for (const blocco of testo.replace(/\r/g, "").split(/^={6,}\s*$/m)) {
    const righe = blocco.replace(/^[﻿\s]+/, "").split("\n");
    if (righe.length < 2) continue;
    const chiave = righe[0].replace(/﻿/g, "").replace(/\s+/g, " ").trim(), info = righe[1];
    const tipo = /evidenziazion|sottolineatur|highlight/i.test(info) ? "frase" : /\bnot[ae]\b/i.test(info) ? "nota" : "";
    const corpo = righe.slice(2).join("\n").trim();
    if (!chiave || !tipo || !corpo || /^\s*<.*(limit|limite).*>\s*$/is.test(corpo)) continue;
    const pos = info.match(/(?:posizione|pos\.|location|loc\.)\s*(\d+)(?:\s*[-–]\s*(\d+))?/i);
    const pag = info.match(/(?:pagina|pag\.|page)\s*(\d+)(?:\s*[-–]\s*(\d+))?/i);
    const n = pos || pag;
    const da = n ? Number(n[1]) : 0, a = n ? Number(n[2] || n[1]) : 0;
    if (!libri.has(chiave)) {
      const x = chiave.match(/^(.*\S)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)$/);
      libri.set(chiave, { chiave, titolo: (x ? x[1] : chiave).replace(/_/g, " "), autore: x ? x[2] : "", frasi: [], note: [] });
    }
    const voce = { testo: corpo, commento: "", pagina: pag ? Number(pag[1]) : 0, da, a, data: dataKindle(info) || new Date().toISOString() };
    libri.get(chiave)[tipo === "frase" ? "frasi" : "note"].push(voce);
  }
  for (const l of libri.values()) {
    l.frasi = togliDoppie(l.frasi);
    // una nota appartiene alla frase che contiene la sua posizione
    for (const n of l.note) {
      const f = l.frasi.find((x) => n.da && x.da <= n.da && x.a >= n.da);
      if (f) { if (!f.commento.includes(n.testo)) f.commento = [f.commento, n.testo].filter(Boolean).join("\n"); }
      else if (!l.frasi.some((x) => x.sola && x.testo === n.testo)) l.frasi.push({ ...n, sola: true });
    }
    delete l.note;
    l.frasi.forEach((f) => (f.impronta = impronta(l.chiave + "|" + (f.sola ? "n" : "f") + "|" + nudo(f.testo))));
  }
  return [...libri.values()].filter((l) => l.frasi.length);
}
// Se allunghi una sottolineatura il Kindle tiene anche la vecchia: vince la più lunga
const siToccano = (x, y) => (!x.da || !y.da) || (x.da <= y.a && y.da <= x.a);
function stessaFrase(x, y) {
  const a = nudo(x.testo), b = nudo(y.testo);
  return siToccano(x, y) && a && b && (a.includes(b) || b.includes(a));
}
function togliDoppie(frasi) {
  const buone = [];
  for (const f of frasi) {
    const i = buone.findIndex((x) => stessaFrase(x, f));
    if (i < 0) buone.push(f);
    else if (nudo(f.testo).length >= nudo(buone[i].testo).length) buone[i] = f;
  }
  return buone;
}

// Quanto si somigliano due titoli, da 0 a 1
function somiglia(k, l) {
  const a = semplice(k.titolo), b = semplice(l.titolo);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const x = new Set(a.split(" ")), y = new Set(b.split(" "));
  const comuni = [...x].filter((p) => y.has(p)).length;
  const autore = new Set(semplice(l.autore).split(" ").filter((p) => p.length > 2));
  const firma = semplice(k.autore + " " + k.titolo).split(" ").some((p) => autore.has(p)) ? .2 : 0;
  // "Titolo" e "Titolo: sottotitolo" sono lo stesso libro, se il titolo non è una parola sola o l'autore torna
  const inizio = (a.startsWith(b + " ") || b.startsWith(a + " ")) && (firma || Math.min(x.size, y.size) > 1) ? .75 : 0;
  return Math.min(1, Math.max(inizio, comuni / Math.max(x.size, y.size)) + firma);
}
function abbina(k) {
  const ricordato = libroDi(stato.abbinamenti[k.chiave]);
  if (ricordato) return ricordato.id;
  const migliore = LIBRI.map((l) => [somiglia(k, l), l.id]).sort((x, y) => y[0] - x[0])[0];
  return migliore && migliore[0] >= .7 ? migliore[1] : "nuovo";
}

async function importaKindle(file) {
  let libri = [];
  try { libri = leggiKindle(await file.text()); } catch (e) { console.warn(e); }
  if (!libri.length) return dialogo({ testo: "Qui non trovo sottolineature. Il file giusto si chiama “My Clippings.txt” e sta nella cartella “documents” del Kindle.", scelte: [["Ho capito", true]] });
  const p = pannello("Dal Kindle", `<p>Ho trovato <b>${quanti(libri.reduce((n, l) => n + l.frasi.length, 0), "appunto", "appunti")}</b> in ${quanti(libri.length, "libro", "libri")}. Controlla dove vanno, poi salva.</p>
    <form class="modulo">${libri.map((k, i) => `<div class="abbina"><b>${pulito(k.titolo)}</b><small>${pulito(k.autore)} · ${quanti(k.frasi.length, "appunto", "appunti")}</small>
      <select name="l${i}" aria-label="Dove metto ${pulito(k.titolo)}"><option value="nuovo">Crea un libro nuovo</option>${LIBRI.map((l) => `<option value="${l.id}">${pulito(l.titolo.slice(0, 60))}</option>`).join("")}<option value="">Salta</option></select></div>`).join("")}
    <label class="spunta"><input type="checkbox" name="copertine" checked><span>Cerca online le copertine dei libri nuovi</span></label>
    <button type="submit" class="tasto grande">Importa</button></form>`);
  const m = p.dentro.querySelector("form");
  libri.forEach((k, i) => (m.elements["l" + i].value = abbina(k)));
  const spunta = m.querySelector(".spunta");
  const guarda = () => (spunta.hidden = !libri.some((k, i) => m.elements["l" + i].value === "nuovo"));
  m.onchange = guarda;
  guarda();
  let cercaCopertine = false;
  m.onsubmit = (e) => { e.preventDefault(); cercaCopertine = !spunta.hidden && m.elements.copertine.checked; p.chiudi(libri.map((k, i) => m.elements["l" + i].value)); };
  const scelte = await p.esito;
  if (!scelte) return;

  const a = attesa("Sistemo le sottolineature…");
  const conto = { nuove: 0, allungate: 0, uguali: 0, trovate: 0, cercate: 0 };
  try {
    for (const [i, k] of libri.entries()) {
      if (!scelte[i]) continue;
      a.testo(`Sistemo “${k.titolo.slice(0, 40)}”…`);
      let l = libroDi(scelte[i]);
      if (!l) {
        const edizione = k.titolo.match(/\s*\((\w+) edition\)\s*$/i);
        l = Object.assign(libroVuoto(), { titolo: (edizione ? k.titolo.slice(0, edizione.index) : k.titolo).slice(0, 400), autore: k.autore.slice(0, 300) });
        if (edizione) l.lingua = { italian: "it", english: "en", french: "fr", spanish: "es", german: "de", portuguese: "pt" }[edizione[1].toLowerCase()] || l.lingua;
        cambiaStato(l, "lettura");
        await salvaLibro(l);
        if (cercaCopertine) await vestiLibro(l);
      }
      stato.abbinamenti[k.chiave] = l.id;
      const daCercare = await unisciKindle(l, k, conto);
      if (daCercare.length && CON_FILE.has(l.id)) {
        let ebook = null;
        try {
          ebook = await apriEbook(await fileDi(l.id));
          conto.cercate += daCercare.length;
          conto.trovate += await collocaFrasi(l, daCercare, ebook, (x) => a.testo(`Cerco le frasi in “${k.titolo.slice(0, 40)}”… ${Math.round(x * 100)}%`));
        } catch (e) { console.warn(e); } finally { chiudiEbook(ebook); }
      }
    }
    salvaStato();
  } catch (e) {
    console.warn(e);
    a.via();
    return dialogo({ testo: "Mi sono fermato a metà: forse il telefono è pieno. Puoi rifare l'importazione, non creo doppioni.", scelte: [["Ho capito", true]] });
  }
  a.via();
  mostra();
  await dialogo({
    testo: ([conto.nuove && quanti(conto.nuove, "appunto nuovo", "appunti nuovi"), conto.allungate && quanti(conto.allungate, "aggiornato", "aggiornati")].filter(Boolean).join(" e ") + "!").replace(/^!$/, "Niente di nuovo: avevo già tutto.")
      + (conto.cercate ? ` Ne ho messi ${conto.trovate} su ${conto.cercate} nel capitolo giusto.` : ""),
    scelte: [["Ottimo", true]]
  });
}

// Copertina e genere per un libro creato dal Kindle. Se non si trova, resta la copertina disegnata
async function vestiLibro(l) {
  try {
    const x = (await cercaOnline([l.titolo, l.autore].join(" "))).find((r) => r.grande && somiglia(r, l) >= .7);
    if (!x) return;
    if (l.genere === "altro") l.genere = x.genere;
    await salvaCopertina(l, await scaricaCopertina(x.grande));
    await salvaLibro(l);
  } catch (e) { console.warn(e); }
}

// Aggiunge solo quello che manca; colori, note e capitoli scelti da te non si toccano
async function unisciKindle(l, k, conto) {
  const vecchie = appuntiDi(l.id).filter((x) => x.origine === "kindle"), scartati = new Set(l.scartati || []);
  const daSalvare = [], daCercare = [];
  for (const f of k.frasi) {
    if (scartati.has(f.impronta)) { conto.uguali++; continue; }
    const tipo = f.sola ? "nota" : "sottolineatura";
    const gia = vecchie.find((x) => x.tipo === tipo && (x.impronta === f.impronta || (!f.sola && stessaFrase(x, f))));
    if (!gia) {
      const n = appuntoNuovo({ libro: l.id, tipo, testo: f.testo, commento: f.commento, origine: "kindle", pagina: f.pagina, da: f.da, a: f.a, data: f.data, impronta: f.impronta });
      vecchie.push(n);
      daSalvare.push(n);
      if (tipo === "sottolineatura") daCercare.push(n);
      conto.nuove++;
      continue;
    }
    let cambiato = false;
    // stessa impronta = stessa frase: se l'hai accorciata tu, resta come l'hai voluta
    if (f.impronta !== gia.impronta && nudo(f.testo).length > nudo(gia.testo).length) {
      Object.assign(gia, { testo: f.testo, da: f.da, a: f.a, impronta: f.impronta, cfi: "", sez: -1, ordine: 0 });
      daCercare.push(gia);
      cambiato = true;
    }
    if (f.commento && !gia.commento) { gia.commento = f.commento; cambiato = true; }
    if (cambiato) { daSalvare.push(gia); conto.allungate++; } else conto.uguali++;
  }
  await salvaAppunti(daSalvare);
  return daCercare;
}

async function guidaKindle() {
  const p = pannello("Dal Kindle", `<ol class="passi">
      <li>Collega il Kindle al PC col cavo e aprilo da <b>Esplora file</b>.</li>
      <li>Entra nella cartella <b>documents</b> e copia <b>My Clippings.txt</b>.</li>
      <li>Passalo al telefono (per esempio con Google Drive) e sceglilo qui sotto.</li></ol>
    <p class="tenue">Puoi rifarlo quando vuoi: aggiungo solo le sottolineature nuove.</p>
    <label class="tasto grande file">${icona("kindle")}Scegli il file<input type="file" accept=".txt,text/plain"></label>`);
  p.dentro.querySelector("input").onchange = (e) => { if (e.target.files[0]) p.chiudi(e.target.files[0]); };
  const file = await p.esito;
  if (file) await importaKindle(file);
}
