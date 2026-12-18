/* ---------- Il lettore ----------
   Qui conta il testo: niente personaggi mentre leggi, solo alla fine di un capitolo. */
const TEMI = {
  chiaro: { nome: "Chiaro", fondo: "#ffffff", testo: "#1c1826", link: "#6a35c9", scuro: false },
  carta: { nome: "Carta", fondo: "#f6ecd6", testo: "#3a2d1c", link: "#9a4a12", scuro: false },
  notte: { nome: "Notte", fondo: "#000000", testo: "#c9c5d1", link: "#b79bff", scuro: true },
  spettro: { nome: "Spettro", fondo: "#1b0e30", testo: "#e6dcf7", link: "#ff8ac2", scuro: true }
};
const CARATTERI = {
  libro: { nome: "Classico", css: '"Noto Serif", Georgia, serif' },
  semplice: { nome: "Semplice", css: 'Roboto, "Segoe UI", system-ui, sans-serif' },
  originale: { nome: "Originale", css: "" }
};
let lettura = null;   // la lettura in corso: { l, vista, ebook, cap, ... }

const temaLettore = () => TEMI[stato.lettore.tema === "auto" ? (document.documentElement.dataset.tema === "scuro" ? "spettro" : "carta") : stato.lettore.tema];
function stiliLibro() {
  const t = temaLettore(), s = stato.lettore, c = CARATTERI[s.carattere].css;
  return `html { color-scheme: ${t.scuro ? "dark" : "light"}; background: ${t.fondo} !important; color: ${t.testo} !important; font-size: ${s.corpo}% !important; -webkit-text-size-adjust: none; text-size-adjust: none; touch-action: pan-x pan-y; }
    body { background: transparent !important; color: inherit !important; -webkit-touch-callout: none; }
    body * { color: inherit !important; background-color: transparent !important; border-color: currentColor !important; }
    a:any-link, a:any-link * { color: ${t.link} !important; text-decoration-thickness: 1px; text-underline-offset: 3px; }
    p, li, dd, blockquote { line-height: ${s.interlinea} !important; -webkit-hyphens: auto; hyphens: auto; orphans: 2; widows: 2; }
    p:not([align]) { text-align: justify; }
    h1, h2, h3, h4 { line-height: 1.25 !important; text-align: start; -webkit-hyphens: none; hyphens: none; }
    ${c ? `html, body, p, li, dd, dt, blockquote, div, span, a, em, i, b, strong, h1, h2, h3, h4, h5, h6, td, th { font-family: ${c} !important; }` : ""}
    div, figure, section, article, aside, table, pre { max-width: 100% !important; min-width: 0 !important; }
    pre { white-space: pre-wrap !important; }
    ::selection { background: ${t.scuro ? "#7b4fe0" : "#ffd98a"}; }`;
}
function vestiLettore() {
  const L = document.getElementById("lettore"), t = temaLettore();
  L.style.setProperty("--fondo-l", t.fondo);
  L.style.setProperty("--testo-l", t.testo);
  L.classList.toggle("buio", t.scuro);
  document.querySelector('meta[name="theme-color"]').content = t.fondo;
  if (!lettura || !lettura.vista || !lettura.vista.renderer) return;
  const r = lettura.vista.renderer;
  r.setAttribute("flow", stato.lettore.scorri ? "scrolled" : "paginated");
  r.setAttribute("margin", "46px");
  r.setAttribute("gap", stato.lettore.margini + "%");
  r.setAttribute("max-inline-size", "760px");
  r.setAttribute("max-column-count", "1");
  if (menoMoto.matches) r.removeAttribute("animated"); else r.setAttribute("animated", "");
  if (r.setStyles) r.setStyles(stiliLibro());
}

/* Molti ebook scrivono la grandezza del testo in misure fisse (12pt, 16px): così la grandezza scelta
   non avrebbe effetto. Qui diventano misure relative, e il testo cresce o cala insieme alla scelta. */
const PAROLE_GRANDEZZA = { "xx-small": .5625, "x-small": .625, small: .8125, medium: 1, large: 1.125, "x-large": 1.5, "xx-large": 2, "xxx-large": 3 };
const UNITA = { px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4 };
function inRelativo(valore) {
  const v = String(valore || "").trim().toLowerCase(), m = /^(-?[\d.]+)(px|pt|pc|in|cm|mm)$/.exec(v);
  if (m) return +(parseFloat(m[1]) * UNITA[m[2]] / 16).toFixed(4) + "rem";
  return Object.hasOwn(PAROLE_GRANDEZZA, v) ? PAROLE_GRANDEZZA[v] + "rem" : null;
}
function ritocca(stile) {
  const n = stile && stile.fontSize && inRelativo(stile.fontSize);
  if (n) stile.setProperty("font-size", n, stile.getPropertyPriority("font-size"));
}
function rendiScalabile(doc) {
  const giro = (regole, profondita = 0) => {
    if (!regole || profondita > 6) return;
    for (const r of regole) {
      ritocca(r.style);
      if (r.cssRules) giro(r.cssRules, profondita + 1);
      if (r.styleSheet) try { giro(r.styleSheet.cssRules, profondita + 1); } catch (e) { /* foglio irraggiungibile */ }
    }
  };
  for (const foglio of doc.styleSheets) { try { giro(foglio.cssRules); } catch (e) { /* foglio irraggiungibile */ } }
  doc.querySelectorAll("[style*=font]").forEach((e) => ritocca(e.style));
}

/* Due dita che si allargano o si stringono sul testo cambiano la grandezza */
function preparaPizzico(s, doc) {
  let inizio = 0, base = 0, scelta = 0;
  const distanza = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const misura = () => document.querySelector("#lettore .misura");
  doc.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 2 || lettura !== s) return;
    inizio = distanza(e.touches);
    base = scelta = stato.lettore.corpo;
  }, { passive: true });
  doc.addEventListener("touchmove", (e) => {
    if (!inizio || e.touches.length !== 2) return;
    e.preventDefault();
    scelta = Math.round(Math.min(240, Math.max(70, base * distanza(e.touches) / inizio)) / 5) * 5;
    const m = misura();
    if (m) { m.hidden = false; m.innerHTML = `<b style="font-size:${Math.min(2.6, scelta / 70)}rem">Aa</b>${scelta}%`; }
  }, { passive: false });
  doc.addEventListener("touchend", (e) => {
    if (!inizio || e.touches.length > 1) return;
    inizio = 0;
    setTimeout(() => { const m = misura(); if (m) m.hidden = true; }, 350);
    if (lettura !== s || scelta === stato.lettore.corpo) return;
    stato.lettore.corpo = scelta;
    salvaStato();
    s.salto = true;
    vibra();
    vestiLettore();
  });
}

async function apriLettore(id, appunto) {
  const l = libroDi(id);
  if (!l || !CON_FILE.has(id)) return vai(l ? "libro/" + id : "libreria", true);
  const L = document.getElementById("lettore");
  const mia = lettura = { l, cap: undefined, salto: true, finito: false };
  L.innerHTML = `<div class="foglio-libro"></div>
    <div class="piede"><span class="dove"></span><span class="quanto"></span></div>
    <header class="alto"><button type="button" class="tondo" data-l="esci" aria-label="Chiudi il libro">${icona("indietro")}</button><b>${pulito(l.titolo)}</b>
      <button type="button" class="tondo" data-l="cerca" aria-label="Cerca nel libro">${icona("lente")}</button><button type="button" class="tondo" data-l="indice" aria-label="Indice">${icona("elenco")}</button><button type="button" class="tondo" data-l="aspetto" aria-label="Aspetto del testo">${icona("testo")}</button></header>
    <div class="misura" hidden></div>
    <footer class="basso"><span class="dove"></span><small class="resta"></small><input type="range" min="0" max="1000" value="0" aria-label="Punto del libro"><button type="button" class="tondo" data-l="torna" aria-label="Torna dov'ero" hidden>${icona("torna")}</button></footer>
    <div class="pennarelli" hidden>${COLORI.map((c, i) => `<button type="button" data-penna="${i}" style="--c:${c.colore}" aria-label="Evidenzia in ${c.nome.toLowerCase()}"></button>`).join("")}
      <button type="button" data-l="nota" aria-label="Evidenzia e scrivi una nota">${icona("piuma")}</button><button type="button" data-l="copia" aria-label="Copia">${icona("incolla")}</button></div>
    <div class="attesa">${PALLA}<p>Apro il libro…</p></div>`;
  L.hidden = false;
  L.classList.remove("barre");
  document.body.classList.add("leggo");
  vestiLettore();
  try {
    const { Overlayer } = await caricaMotore();
    const ebook = await apriEbook(await fileDi(id));
    if (lettura !== mia) return chiudiEbook(ebook);
    const vista = document.createElement("foliate-view");
    Object.assign(mia, { ebook, vista, Overlayer });
    L.querySelector(".foglio-libro").append(vista);
    ascoltaVista(mia);
    await vista.open(ebook);
    if (lettura !== mia) return;
    vestiLettore();
    const punto = appunto && APPUNTI.find((a) => a.id === appunto);
    await vista.init({ lastLocation: (punto && punto.cfi) || l.posizione || (l.avanzamento > 0 && l.avanzamento < 1 ? { fraction: l.avanzamento } : null) });
    if (lettura !== mia) return;
    L.querySelector(".attesa").remove();
    if (l.stato === "leggere") cambiaStato(l, "lettura");
    l.ultimo = Date.now();
    salvaLibro(l).catch(() => {});
    restaSveglio();
    if (!l.posizione) mostraBarre(true);
  } catch (e) {
    console.warn(e);
    if (lettura !== mia) return;
    vai("libro/" + id, true);
    dialogo({ testo: e instanceof NonLeggibile ? e.message : "Non riesco ad aprire questo libro. Prova a ricollegare l'ebook.", scelte: [["Ho capito", true]] });
  }
}
function chiudiLettore() {
  if (!lettura) return;
  const { vista, ebook } = lettura;
  salvaPosto(true);
  lettura = null;
  try { vista?.close(); } catch (e) { /* già chiusa */ }
  chiudiEbook(ebook);
  const L = document.getElementById("lettore");
  L.hidden = true;
  L.innerHTML = "";
  document.body.classList.remove("leggo");
  lasciaDormire();
  applicaTema();
}

/* ---------- Cosa succede mentre si legge ---------- */
function ascoltaVista(s) {
  const { vista, l, Overlayer } = s;
  vista.addEventListener("load", ({ detail: { doc, index } }) => {
    try { rendiScalabile(doc); } catch (e) { console.warn(e); }
    preparaPizzico(s, doc);
    let orologio;
    doc.addEventListener("selectionchange", () => {
      clearTimeout(orologio);
      orologio = setTimeout(() => guardaSelezione(s, doc, index), 220);
    });
    doc.addEventListener("click", (e) => {
      if (e.target.closest && e.target.closest("a[href]")) return;
      s.annotazione = false;
      const x = posizioneTocco(e, doc);
      // prima si lascia dire al motore se il dito è su una sottolineatura
      setTimeout(() => {
        const sel = doc.getSelection();
        if (s.annotazione || (sel && sel.type === "Range") || lettura !== s) return;
        tocco(s, x / innerWidth);
      });
    });
    doc.addEventListener("contextmenu", (e) => { if (e.pointerType !== "mouse") e.preventDefault(); });
  });
  vista.addEventListener("relocate", ({ detail }) => {
    if (lettura !== s) return;
    s.posto = { cfi: detail.cfi, parte: detail.fraction ?? 0, minuti: detail.time ? detail.time.section : null };
    const c = vista.renderer.getContents()[0];
    const cap = c && detail.range ? trovaCapitolo(l.capitoli, s.ebook, c.index, detail.range) : null;
    scriviPiede(s, cap);
    const prima = s.cap;
    s.cap = cap;
    if (!s.salto) segnaGiorno();
    if (!s.salto && prima && cap && prima !== cap) capitoloFinito(s, prima, cap);
    s.salto = false;
    if (vista.renderer.atEnd && !s.finito && l.stato !== "finito") {
      s.finito = true;
      annuncia("Ultima pagina!", ["Cattura!", async () => { vai("libro/" + l.id, true); await finisci(l); }]);
    }
    clearTimeout(s.orologio);
    s.orologio = setTimeout(salvaPosto, 700);
  });
  vista.addEventListener("create-overlay", ({ detail: { index } }) => {
    appuntiDi(l.id).filter((a) => a.cfi && (a.sez === index || a.sez < 0)).forEach((a) => vista.addAnnotation({ value: a.cfi }).catch(() => {}));
  });
  vista.addEventListener("draw-annotation", ({ detail: { draw, annotation } }) => {
    const a = APPUNTI.find((x) => x.libro === l.id && x.cfi === annotation.value);
    if (!a) return;
    draw((rettangoli, o) => {
      const g = Overlayer.highlight(rettangoli, o);
      if (!a.commento) return g;
      const gruppo = document.createElementNS("http://www.w3.org/2000/svg", "g");   // la riga sotto dice: qui c'è una nota
      gruppo.append(g, Overlayer.underline(rettangoli, { ...o, width: 2.5 }));
      return gruppo;
    }, { color: COLORI[a.colore].colore });
  });
  vista.addEventListener("show-annotation", ({ detail: { value } }) => {
    s.annotazione = true;
    const a = APPUNTI.find((x) => x.libro === l.id && x.cfi === value);
    if (a) apriDalLettore(s, a);
  });
  vista.addEventListener("external-link", (e) => {
    e.preventDefault();
    const url = e.detail.a.href;
    if (/^https?:/.test(url)) dialogo({ testo: "Questo collegamento esce dal libro. Lo apro nel browser?", scelte: [["Resto qui", false], ["Aprilo", true]] }).then((si) => si && window.open(url, "_blank", "noopener,noreferrer"));
  });
  vista.addEventListener("link", () => { s.ritorno = s.posto?.cfi; s.salto = true; mostraTorna(s); });
}
// Il foglio è un'unica striscia larghissima: serve sapere dove cade il dito sullo schermo
function posizioneTocco(e, doc) {
  const cornice = doc.defaultView.frameElement;
  return cornice ? e.clientX + cornice.getBoundingClientRect().left : e.screenX - (window.screenX || 0);
}
function tocco(s, x) {
  const L = document.getElementById("lettore");
  if (!document.querySelector(".pennarelli").hidden) return nascondiPenne(s);
  if (L.classList.contains("barre")) return mostraBarre(false);
  if (stato.lettore.scorri || (x > .3 && x < .7)) return mostraBarre(true);
  if (x <= .3) s.vista.goLeft(); else s.vista.goRight();
}
function mostraBarre(si) { document.getElementById("lettore").classList.toggle("barre", si); }
function mostraTorna(s) { const b = document.querySelector('#lettore [data-l="torna"]'); if (b) b.hidden = !s.ritorno; }

function scriviPiede(s, cap) {
  const L = document.getElementById("lettore"), p = Math.round(s.posto.parte * 100);
  L.querySelectorAll(".dove").forEach((e) => (e.textContent = cap ? cap.titolo : ""));
  L.querySelector(".quanto").textContent = p + "%";
  const min = s.posto.minuti;
  L.querySelector(".resta").textContent = min == null ? "" : min < 1 ? "Ultima pagina di questa parte" : `Circa ${Math.ceil(min)} min per finire questa parte`;
  const r = L.querySelector(".basso input");
  if (document.activeElement !== r) r.value = Math.round(s.posto.parte * 1000);
}
function salvaPosto(subito) {
  const s = lettura;
  if (!s || !s.posto || (!s.posto.cfi && !subito)) return;
  clearTimeout(s.orologio);
  s.l.posizione = s.posto.cfi || "";
  if (s.l.stato !== "finito") s.l.avanzamento = Math.min(1, Math.max(0, s.posto.parte));
  s.l.ultimo = Date.now();
  return salvaLibro(s.l).catch(() => {});
}
document.addEventListener("visibilitychange", () => { if (!lettura) return; if (document.hidden) salvaPosto(true); else restaSveglio(); });

// Passando da un capitolo al successivo, una volta sola, Gengar propone il riassunto
function capitoloFinito(s, prima, dopo) {
  const { l } = s, i = l.capitoli.indexOf(prima);
  if (prima.minore || l.capitoli.indexOf(dopo) !== i + 1 || l.festeggiati.includes(prima.id)) return;
  l.festeggiati.push(prima.id);
  vibra([8, 40, 8]);
  annuncia("Capitolo finito!", ["Scrivi il riassunto", () => riassuntoVeloce(l, prima)]);
}
async function riassuntoVeloce(l, cap) {
  const vecchio = APPUNTI.find((a) => a.libro === l.id && a.tipo === "riassunto" && a.capitolo === cap.id);
  const frasi = inOrdine(appuntiDi(l.id).filter((a) => a.capitolo === cap.id && a.tipo !== "riassunto"));
  const p = pannello(cap.titolo, `<div class="suggerisce">${figura(GENGAR)}<p>Cosa ti porti via da questo capitolo?</p></div>
    <textarea class="grande" rows="7" aria-label="Riassunto">${pulito(vecchio ? vecchio.testo : "")}</textarea><small class="salvato" aria-live="polite"></small>
    <button type="button" class="tasto grande" data-chiudi>Fatto</button>
    ${frasi.length ? `<h3>Le tue sottolineature</h3>${frasi.map((a) => `<blockquote style="--c:${COLORI[a.colore].colore}">${pulito(a.testo)}</blockquote>`).join("")}` : ""}`);
  const t = p.dentro.querySelector("textarea");
  t.oninput = () => rimanda(t, () => salvaRiassunto(l, cap.id, t.value, p.dentro.querySelector(".salvato")));
  t.focus();
  await p.esito;
  await subito(t);
}

/* ---------- Evidenziare ---------- */
function guardaSelezione(s, doc, index) {
  if (lettura !== s) return;
  const sel = doc.getSelection(), penne = document.querySelector(".pennarelli");
  const testo = sel && sel.type === "Range" ? sel.toString().replace(/[ \t]+/g, " ").trim() : "";
  if (!testo) { s.scelta = null; penne.hidden = true; return; }
  s.scelta = { testo, range: sel.getRangeAt(0).cloneRange(), index };
  if (penne.hidden) {
    mostraBarre(false);
    // se la frase è in fondo alla pagina i pennarelli vanno in alto, per non coprirla
    penne.classList.toggle("su", s.scelta.range.getBoundingClientRect().bottom > innerHeight * .7);
    penne.hidden = false;
    muovi(penne, [{ transform: "translate(-50%, 90px)" }, { transform: "translate(-50%, 0)" }], 260, { easing: MOLLA });
  }
}
function nascondiPenne(s) {
  s.scelta = null;
  document.querySelector(".pennarelli").hidden = true;
  s.vista.deselect();
}
async function evidenzia(s, colore) {
  const scelta = s.scelta;
  if (!scelta) return null;
  const { l, vista, ebook } = s;
  const cap = trovaCapitolo(l.capitoli, ebook, scelta.index, scelta.range);
  // quante lettere ci sono prima: serve a tenere gli appunti nell'ordine del libro
  const prima = scelta.range.cloneRange();
  prima.setStart(scelta.range.startContainer.ownerDocument.body, 0);
  prima.setEnd(scelta.range.startContainer, scelta.range.startOffset);
  const a = appuntoNuovo({
    libro: l.id, capitolo: cap ? cap.id : "", tipo: "sottolineatura", testo: scelta.testo, colore, origine: "lettore",
    cfi: vista.getCFI(scelta.index, scelta.range), sez: scelta.index, ordine: (scelta.index + 1) * 1e7 + nudo(prima.toString()).length
  });
  const gemella = APPUNTI.find((x) => x.libro === l.id && x.cfi === a.cfi);
  nascondiPenne(s);
  try {
    if (gemella) { gemella.colore = colore; await salvaAppunti([gemella]); await vista.addAnnotation({ value: gemella.cfi }); return gemella; }
    await salvaAppunti([a]);
    await vista.addAnnotation({ value: a.cfi });
    vibra();
    return a;
  } catch (e) { console.warn(e); annuncia("Non riesco a salvare: forse il telefono è pieno"); return null; }
}
async function apriDalLettore(s, a) {
  const vecchio = a.cfi;
  const esito = await modificaAppunto(a, { dalLettore: true });
  if (lettura !== s || !esito) return;
  await s.vista.deleteAnnotation({ value: vecchio }).catch(() => {});
  if (esito !== "cancellato" && a.cfi) await s.vista.addAnnotation({ value: a.cfi }).catch(() => {});
}

/* ---------- Indice, ricerca, aspetto ---------- */
async function salta(s, dove) {
  s.ritorno = s.posto?.cfi;
  s.salto = true;
  mostraBarre(false);
  await s.vista.goTo(dove);
  mostraTorna(s);
}
async function pannelloIndice(s) {
  const p = pannello("Indice", `<div class="voci indice">${s.l.capitoli.map((c, i) => `<button type="button" data-i="${i}" ${c === s.cap ? 'aria-current="true"' : ""} class="${c.minore ? "minore" : ""}">${pulito(c.titolo)}</button>`).join("") || "<p>Questo libro non ha un indice.</p>"}</div>`);
  p.dentro.querySelector("[aria-current]")?.scrollIntoView({ block: "center" });
  p.dentro.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) p.chiudi(s.l.capitoli[Number(b.dataset.i)]); };
  const c = await p.esito;
  if (c && lettura === s) salta(s, c.href || c.sez);
}
async function pannelloCerca(s) {
  const p = pannello("Cerca nel libro", `<form class="cerca"><input type="search" name="q" placeholder="Parola o frase" value="${pulito(s.cercata || "")}" autocomplete="off" enterkeyhint="search"><button class="tasto" type="submit">${icona("lente")}<span class="solo-voce">Cerca</span></button></form><div class="risultati voci"></div>`);
  const lista = p.dentro.querySelector(".risultati");
  let giro = 0;
  p.dentro.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const q = e.target.elements.q.value.trim(), mio = ++giro;
    if (!q) return;
    s.cercata = q;
    e.target.elements.q.blur();
    lista.innerHTML = `<div class="attesa">${PALLA}<p>Cerco…</p></div>`;
    let n = 0, html = "";
    try {
      for await (const r of s.vista.search({ query: q })) {
        if (mio !== giro || lettura !== s) return;
        if (!r.subitems) continue;
        html += `<h3 class="parte">${pulito(r.label)}</h3>` + r.subitems.slice(0, 100).map((x) => `<button type="button" data-cfi="${pulito(x.cfi)}"><span>${pulito(x.excerpt.pre)}<mark>${pulito(x.excerpt.match)}</mark>${pulito(x.excerpt.post)}</span></button>`).join("");
        n += r.subitems.length;
        if (n >= 300) break;
      }
    } catch (err) { console.warn(err); }
    lista.innerHTML = html || `<p class="vuoto-testo">Non c'è in questo libro.</p>`;
  };
  lista.onclick = (e) => { const b = e.target.closest("[data-cfi]"); if (b) p.chiudi(b.dataset.cfi); };
  if (!s.cercata) p.dentro.querySelector("input").focus();
  const cfi = await p.esito;
  giro++;
  if (lettura !== s) return;
  if (cfi) await salta(s, cfi); else s.vista.clearSearch();
}
function pannelloAspetto() {
  const s = stato.lettore;
  const p = pannello("Aspetto", `<div class="modulo">
    <div class="temi">${[["auto", { nome: "Auto", fondo: "linear-gradient(120deg,#f6ecd6 50%,#1b0e30 50%)", testo: "#e5277f" }], ...Object.entries(TEMI)].map(([k, t]) => `<button type="button" data-tema="${k}" aria-pressed="${s.tema === k}" style="background:${t.fondo};color:${t.testo}">Aa<small>${t.nome}</small></button>`).join("")}</div>
    <div class="grandezza"><button type="button" class="tasto chiaro" data-corpo="-10" aria-label="Testo più piccolo"><small>A</small>−</button><output><b style="font-size:${s.corpo / 100}rem">Aa</b>${s.corpo}%</output><button type="button" class="tasto chiaro" data-corpo="10" aria-label="Testo più grande">A+</button></div>
    <p class="tenue centro">Puoi anche allargare o stringere due dita sul testo.</p>
    <fieldset class="segmenti"><legend>Carattere</legend>${Object.entries(CARATTERI).map(([k, c]) => `<label><input type="radio" name="carattere" value="${k}" ${s.carattere === k ? "checked" : ""}><span style='font-family:${c.css || "inherit"}'>${c.nome}</span></label>`).join("")}</fieldset>
    <label>Spazio tra le righe<input type="range" name="interlinea" min="1.2" max="2.2" step="0.1" value="${s.interlinea}"></label>
    <label>Margini<input type="range" name="margini" min="3" max="16" step="1" value="${s.margini}"></label>
    <label class="spunta"><input type="checkbox" name="scorri" ${s.scorri ? "checked" : ""}><span>Scorri in verticale invece di sfogliare</span></label>
    <label class="spunta"><input type="checkbox" name="sveglio" ${stato.sveglio ? "checked" : ""}><span>Tieni acceso lo schermo mentre leggo</span></label></div>`, "basso leggero");
  const applica = () => { salvaStato(); if (lettura) lettura.salto = true; vestiLettore(); };
  p.dentro.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.tema) { s.tema = b.dataset.tema; p.dentro.querySelectorAll("[data-tema]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }
    else if (b.dataset.corpo) { s.corpo = Math.min(240, Math.max(70, Math.round((s.corpo + Number(b.dataset.corpo)) / 5) * 5)); p.dentro.querySelector("output").innerHTML = `<b style="font-size:${s.corpo / 100}rem">Aa</b>${s.corpo}%`; }
    vibra();
    applica();
  });
  p.dentro.addEventListener("change", (e) => {
    const c = e.target;
    if (c.name === "carattere") s.carattere = c.value;
    else if (c.name === "scorri") s.scorri = c.checked;
    else if (c.name === "sveglio") { stato.sveglio = c.checked; if (c.checked) restaSveglio(); else lasciaDormire(); }
    else s[c.name] = Number(c.value);
    applica();
  });
}

/* Lo schermo resta acceso mentre si legge */
let veglia = null;
async function restaSveglio() {
  if (!stato.sveglio || veglia || !lettura || !navigator.wakeLock) return;
  try { veglia = await navigator.wakeLock.request("screen"); veglia.addEventListener("release", () => (veglia = null)); if (!lettura) lasciaDormire(); } catch (e) { veglia = null; }
}
function lasciaDormire() { if (veglia) { veglia.release().catch(() => {}); veglia = null; } }

/* ---------- Pulsanti del lettore ---------- */
function preparaLettore() {
  const L = document.getElementById("lettore");
  // senza questo, toccare un pennarello toglierebbe la selezione
  L.addEventListener("pointerdown", (e) => { if (e.target.closest(".pennarelli")) e.preventDefault(); });
  L.addEventListener("click", async (e) => {
    const b = e.target.closest("button"), s = lettura;
    if (!b || !s || b.closest(".cartello")) return;
    if (b.dataset.penna) return evidenzia(s, Number(b.dataset.penna));
    const cosa = b.dataset.l;
    if (cosa === "esci") return indietro();
    if (!s.vista) return;
    if (cosa === "nota") { const a = await evidenzia(s, 0); if (a) apriDalLettore(s, a); }
    else if (cosa === "copia") { const t = s.scelta && s.scelta.testo; nascondiPenne(s); try { await navigator.clipboard.writeText(t); annuncia("Copiata"); } catch (err) { annuncia("Non riesco a copiare"); } }
    else if (cosa === "indice") pannelloIndice(s);
    else if (cosa === "cerca") pannelloCerca(s);
    else if (cosa === "aspetto") pannelloAspetto();
    else if (cosa === "torna" && s.ritorno) { const r = s.ritorno; s.ritorno = null; s.salto = true; await s.vista.goTo(r); mostraTorna(s); }
  });
  L.addEventListener("change", (e) => {
    if (!e.target.matches(".basso input") || !lettura?.vista) return;
    const s = lettura;
    s.ritorno = s.posto?.cfi;
    s.salto = true;
    e.target.blur();
    s.vista.goToFraction(e.target.value / 1000).then(() => mostraTorna(s));
  });
}
