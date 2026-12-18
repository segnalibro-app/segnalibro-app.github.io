/* ---------- La pagina di un libro: scheda, capitoli e appunti ---------- */
let aperti = new Set();        // i capitoli aperti, per ritrovarli così dopo una modifica
let libroAperto = "";
let mostraMinori = false;

function paginaLibro(m, id) {
  const l = libroDi(id);
  if (!l) return vai("libreria", true);
  if (libroAperto !== id) { aperti = new Set(); mostraMinori = false; libroAperto = id; }
  const file = CON_FILE.has(id), g = genereDi(l), chi = compagnoDi(l), visto = conosciuto(chi);
  const date = [l.iniziato && "Iniziato il " + dataBella(l.iniziato), l.finito && "Finito il " + dataBella(l.finito)].filter(Boolean).join(" · ");
  m.innerHTML = `<div class="scheda-libro" style="--g:${g.colore}">
    <header class="cima"><button type="button" class="tondo" data-fai="indietro" aria-label="Indietro">${icona("indietro")}</button>
      <button type="button" class="tondo" data-fai="menuLibro" data-id="${id}" aria-label="Altre azioni">${icona("punti")}</button></header>
    <div class="vetrina"><div class="libro-vetrina olo">${copertinaHtml(l)}<span class="riflesso"></span></div>
      <button type="button" class="compagno ${visto ? "" : "nascosto-ancora"}" data-dex="${chi}" aria-label="${visto ? POKEMON[chi] : "Compagno ancora nascosto"}">${figura(chi, visto ? "respira" : "sagoma")}${visto ? "" : "<b>?</b>"}</button></div>
    <h1>${pulito(l.titolo)}</h1><p class="autore">${pulito(l.autore || "Autore sconosciuto")}</p>
    <div class="etichette"><span class="etichetta pieno">${g.nome}</span><span class="etichetta">${LINGUE[l.lingua]}</span>${l.catturato ? `<span class="etichetta">${PALLA}${POKEMON[presoDi(l)]} catturato</span>` : ""}</div>
    ${barraEsp(l)}
    ${date ? `<p class="tenue centro">${date}</p>` : ""}
    <div class="stelle-voto" role="group" aria-label="Voto">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-voto="${n}" aria-label="${quanti(n, "stella", "stelle")}" aria-pressed="${n <= l.voto}">${icona("stella")}</button>`).join("")}</div>
    <div class="azioni-libro">
      ${file ? `<button type="button" class="tasto grande" data-fai="leggi" data-id="${id}">${icona("occhio")}${l.posizione ? "Continua a leggere" : "Leggi"}</button>`
      : `<label class="tasto chiaro file">${icona("occhio")}${l.impronta ? "Ricollega l'ebook" : "Collega l'ebook"}<input type="file" id="collega" accept="${TIPI_EBOOK}"></label>`}
      ${l.stato === "leggere" ? `<button type="button" class="tasto ${file ? "chiaro" : "grande"}" data-fai="inizia" data-id="${id}">Comincia questo libro</button>` : ""}
      ${l.stato === "lettura" ? `<button type="button" class="tasto cattura-tasto" data-fai="finito" data-id="${id}">${PALLA}L'ho finito: cattura!</button>` : ""}
    </div>
    ${!file && l.stato === "lettura" ? `<label class="cursore">A che punto sei sul Kindle?<input type="range" id="punto" min="0" max="100" value="${percento(l)}"></label>` : ""}
    <div class="titolo-sezione"><h2>I tuoi appunti</h2><button type="button" class="tasto vuoto" data-fai="capitoli" data-id="${id}">${icona("matita")}Capitoli</button></div>
    <div id="capitoli"></div></div>`;
  cartaViva = m.querySelector(".vetrina .olo");
  riempiCopertine(m);
  mostraCapitoli(l);

  m.querySelector(".stelle-voto").onclick = async (e) => {
    const b = e.target.closest("[data-voto]");
    if (!b) return;
    const n = Number(b.dataset.voto);
    l.voto = l.voto === n ? 0 : n;   // toccare di nuovo la stessa stella toglie il voto
    vibra();
    m.querySelectorAll("[data-voto]").forEach((x) => x.setAttribute("aria-pressed", Number(x.dataset.voto) <= l.voto));
    muovi(b, [{ transform: "scale(1.7) rotate(20deg)" }, { transform: "none" }], 350, { easing: MOLLA });
    await salvaLibro(l);
  };
  const collega = document.getElementById("collega");
  if (collega) collega.onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) collegaEbook(l, f); };
  const punto = document.getElementById("punto");
  if (punto) {
    punto.oninput = () => {
      l.avanzamento = punto.value / 100;
      m.querySelector(".esp u").style.transform = `scaleX(${l.avanzamento})`;
      m.querySelector(".esp b").textContent = punto.value + "%";
    };
    punto.onchange = () => { l.ultimo = Date.now(); salvaLibro(l); };
  }
}

async function collegaEbook(l, file) {
  const a = attesa("Leggo l'indice e cerco le tue frasi…");
  let esame = null;
  try {
    esame = await esaminaEbook(file);
    const altro = LIBRI.find((x) => x.id !== l.id && x.impronta === esame.impronta);
    if (altro) { a.via(); return dialogo({ testo: `Questo ebook è già collegato a “${altro.titolo}”.`, scelte: [["Ho capito", true]] }); }
    if (!l.copertina && esame.copertina) await salvaCopertina(l, esame.copertina);
    await attaccaEbook(l, file, esame);
    a.via();
    if (libroAperto === l.id && location.hash === "#libro/" + l.id) mostra();
    annuncia("Ebook collegato: " + quanti(l.capitoli.filter((c) => !c.minore).length, "capitolo", "capitoli"));
  } catch (e) {
    console.warn(e);
    a.via();
    dialogo({ testo: e instanceof NonLeggibile ? e.message : "Non sono riuscito a salvarlo. Forse il telefono è pieno.", scelte: [["Ho capito", true]] });
  } finally { chiudiEbook(esame?.ebook); }
}

/* ---------- Capitoli ---------- */
function mostraCapitoli(l) {
  const dove = document.getElementById("capitoli");
  if (!dove) return;
  const suoi = appuntiDi(l.id), noti = new Set(l.capitoli.map((c) => c.id));
  const di = (cap) => suoi.filter((a) => !a.daSistemare && (cap ? a.capitolo === cap : !a.capitolo || !noti.has(a.capitolo)));
  const sparsi = suoi.filter((a) => a.daSistemare);
  const minori = l.capitoli.filter((c) => c.minore && !di(c.id).length);
  let parte = "", n = 0;
  const pezzi = l.capitoli.filter((c) => mostraMinori || !minori.includes(c)).map((c) => {
    const titolo = c.parte && c.parte !== parte ? `<h3 class="parte">${pulito(c.parte)}</h3>` : "";
    parte = c.parte;
    if (!c.minore) n++;
    return titolo + capitoloHtml(c.id, c.titolo, c.minore ? "·" : n, di(c.id));
  });
  dove.innerHTML = (sparsi.length ? `<div class="sparsi"><h3>Da sistemare (${sparsi.length})</h3><p class="tenue">Non ho trovato queste frasi nel libro. Toccale per scegliere il capitolo.</p>${sparsi.map((a) => appuntoHtml(a)).join("")}</div>` : "")
    + capitoloHtml("", "Tutto il libro", icona("stella"), di(""))
    + pezzi.join("")
    + (minori.length ? `<button type="button" class="tasto vuoto" data-fai="minori" data-id="${l.id}">${mostraMinori ? "Nascondi" : "Mostra"} altre ${minori.length} pagine (indice, note…)</button>` : "")
    + (!l.capitoli.length ? `<div class="invito"><p>Dividi gli appunti per capitolo: dimmi quanti sono, oppure collega l'ebook e li trovo da solo.</p><button type="button" class="tasto chiaro" data-fai="capitoli" data-id="${l.id}">Imposta i capitoli</button></div>` : "");
  dove.querySelectorAll(".capitolo").forEach((c) => { if (aperti.has(c.dataset.cap)) riempiCapitolo(c, l); });
}
function capitoloHtml(id, titolo, segno, lista) {
  const riassunto = lista.some((a) => a.tipo === "riassunto" && a.testo.trim()), altri = lista.filter((a) => a.tipo !== "riassunto").length;
  return `<section class="capitolo" data-cap="${id}"><button type="button" class="testa" aria-expanded="${aperti.has(id)}"><span class="numero">${segno}</span><span class="nome">${pulito(titolo)}</span>
    <span class="conti">${riassunto ? `<em title="Riassunto scritto">${icona("foglio")}</em>` : ""}${altri ? `<em>${altri}</em>` : ""}</span>${icona("giu")}</button><div class="corpo"></div></section>`;
}
function riempiCapitolo(sezione, l) {
  const cap = sezione.dataset.cap, noti = new Set(l.capitoli.map((c) => c.id));
  const lista = appuntiDi(l.id).filter((a) => !a.daSistemare && (cap ? a.capitolo === cap : !a.capitolo || !noti.has(a.capitolo)));
  const r = lista.find((a) => a.tipo === "riassunto");
  const corpo = sezione.querySelector(".corpo");
  corpo.innerHTML = `<label class="riassunto"><span>${cap ? "Riassunto" : "Riassunto del libro"}</span><textarea rows="3" placeholder="${cap ? "Le cose importanti di questo capitolo…" : "Di cosa parla, cosa ti porti via…"}">${pulito(r ? r.testo : "")}</textarea><small class="salvato" aria-live="polite"></small></label>
    ${inOrdine(lista.filter((a) => a.tipo !== "riassunto")).map((a) => appuntoHtml(a)).join("")}
    <div class="aggiungi-riga"><button type="button" class="tasto chiaro" data-nuovo="nota">${icona("piuma")}Nota</button><button type="button" class="tasto chiaro" data-nuovo="sottolineatura">${icona("evidenzia")}Frase</button><button type="button" class="tasto chiaro" data-nuovo="incolla">${icona("incolla")}Incolla</button></div>`;
  const t = corpo.querySelector("textarea");
  cresci(t);
  t.oninput = () => { cresci(t); rimanda(t, () => salvaRiassunto(l, cap, t.value, corpo.querySelector(".salvato"))); };
  t.onblur = () => subito(t);
}
// La casella si allunga con il testo
function cresci(t) { t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 4, 2400) + "px"; }

/* Salvataggio automatico: mezzo secondo dopo l'ultima lettera, o subito se si esce */
const inSospeso = new Map();
function rimanda(chi, cosa) {
  clearTimeout(inSospeso.get(chi)?.orologio);
  inSospeso.set(chi, { cosa, orologio: setTimeout(() => subito(chi), 500) });
}
function subito(chi) {
  const s = inSospeso.get(chi);
  if (!s) return;
  clearTimeout(s.orologio);
  inSospeso.delete(chi);
  return s.cosa();
}
const salvaSospesi = () => Promise.all([...inSospeso.keys()].map(subito));
document.addEventListener("visibilitychange", () => { if (document.hidden) salvaSospesi(); });
window.addEventListener("pagehide", salvaSospesi);

async function salvaRiassunto(l, cap, testo, segno) {
  let a = APPUNTI.find((x) => x.libro === l.id && x.tipo === "riassunto" && x.capitolo === cap);
  if (!a && !testo.trim()) return;
  if (!a) { a = appuntoNuovo({ libro: l.id, capitolo: cap, tipo: "riassunto" }); APPUNTI.push(a); }
  a.testo = testo;
  try {
    if (testo.trim()) await salvaAppunti([a]); else await cancellaAppunto(a.id);
    if (segno) { segno.textContent = "Salvato"; muovi(segno, [{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], 1600, { fill: "forwards" }); }
  } catch (e) { annuncia("Non riesco a salvare: copia il testo per non perderlo"); }
}

function appuntoHtml(a, conLibro = false) {
  const l = libroDi(a.libro), cap = l && l.capitoli.find((c) => c.id === a.capitolo);
  return `<article class="appunto ${a.tipo}" style="--c:${COLORI[a.colore].colore}"><button type="button" class="apri" data-appunto="${a.id}">
    ${conLibro ? `<small class="da-dove">${pulito(l ? l.titolo : "")}${cap ? " · " + pulito(cap.titolo) : ""}</small>` : ""}
    <span class="testo">${pulito(a.testo)}</span>${a.commento ? `<span class="commento">${icona("piuma")}<span>${pulito(a.commento)}</span></span>` : ""}
    ${a.pagina ? `<small>pag. ${a.pagina}</small>` : ""}</button>
    <button type="button" class="cuore" data-preferito="${a.id}" aria-pressed="${a.preferito}" aria-label="Preferito">${icona("cuore")}</button></article>`;
}

/* ---------- Scrivere o correggere un appunto ---------- */
const scelteCapitoli = (l, scelto) => `<option value="">Tutto il libro</option>` + l.capitoli.map((c) => `<option value="${c.id}" ${c.id === scelto ? "selected" : ""}>${pulito(c.titolo.slice(0, 70))}</option>`).join("");
const tavolozza = (scelto) => `<div class="tavolozza" role="group" aria-label="Colore">${COLORI.map((c, i) => `<button type="button" data-colore="${i}" style="--c:${c.colore}" aria-label="${c.nome}" aria-pressed="${i === scelto}"></button>`).join("")}</div>`;

async function modificaAppunto(a, { nuovo = false, dalLettore = false } = {}) {
  const l = libroDi(a.libro), frase = a.tipo === "sottolineatura";
  let colore = a.colore;
  const p = pannello(a.tipo === "riassunto" ? "Riassunto" : frase ? (nuovo ? "Nuova frase" : "Sottolineatura") : (nuovo ? "Nuova nota" : "Nota"), `<form class="modulo">
    <label>${frase ? "Frase del libro" : "Testo"}<textarea name="testo" rows="5" required>${pulito(a.testo)}</textarea></label>
    ${frase ? `<label>La tua nota<textarea name="commento" rows="2" placeholder="Cosa ne pensi?">${pulito(a.commento)}</textarea></label>` : ""}
    ${a.tipo !== "riassunto" ? tavolozza(colore) + `<label>Capitolo<select name="capitolo">${scelteCapitoli(l, a.capitolo)}</select></label>` : ""}
    <button type="submit" class="tasto grande">Salva</button>
    ${nuovo ? "" : `<div class="due">${a.cfi && CON_FILE.has(l.id) && !dalLettore ? `<button type="button" class="tasto chiaro" data-a="vai">${icona("occhio")}Vai al punto</button>` : `<button type="button" class="tasto chiaro" data-a="copia">${icona("incolla")}Copia</button>`}
    <button type="button" class="tasto rosso" data-a="cancella">${icona("cestino")}Cancella</button></div>`}</form>`);
  const m = p.dentro.querySelector("form");
  m.querySelectorAll("textarea").forEach((t) => { cresci(t); t.oninput = () => cresci(t); });
  if (nuovo) m.elements.testo.focus();
  m.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.colore) { colore = Number(b.dataset.colore); vibra(); m.querySelectorAll("[data-colore]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }
    else if (b.dataset.a === "copia") { try { await navigator.clipboard.writeText(a.testo); annuncia("Copiata"); } catch (err) { annuncia("Non riesco a copiare"); } }
    else if (b.dataset.a === "vai") p.chiudi("vai");
    else if (b.dataset.a === "cancella" && await dialogo({ testo: "La cancello per sempre?", scelte: [["No, la tengo", false], ["Sì, cancella", true]], pericolo: true })) {
      try { await cancellaAppunto(a.id); p.chiudi("cancellato"); } catch (err) { annuncia("Non ci sono riuscito, riprova"); }
    }
  });
  m.onsubmit = async (e) => {
    e.preventDefault();
    const testo = m.elements.testo.value.trim(), copia = { ...a };
    if (!testo) return annuncia("Scrivi qualcosa, oppure cancella");
    const cambiata = testo !== a.testo;
    Object.assign(a, { testo, colore });
    if (frase) a.commento = m.elements.commento.value.trim();
    if (m.elements.capitolo) { a.capitolo = m.elements.capitolo.value; a.daSistemare = false; }
    try {
      await salvaAppunti([a]);
      p.chiudi(cambiata && frase && a.origine === "mano" ? "cercala" : "salvato");
    } catch (err) { Object.assign(a, copia); annuncia("Non riesco a salvare: forse il telefono è pieno"); }
  };
  const esito = await p.esito;
  if (esito === "vai") { await salvaSospesi(); vai("leggi/" + l.id + "/" + a.id); }
  else if (esito === "cercala" && CON_FILE.has(l.id)) await ritrova(l, [a]);
  return esito;
}
// Cerca nell'ebook le frasi scritte o incollate a mano
async function ritrova(l, lista) {
  const a = attesa("Cerco la frase nel libro…");
  let ebook = null, n = 0;
  try { ebook = await apriEbook(await fileDi(l.id)); n = await collocaFrasi(l, lista, ebook); }
  catch (e) { console.warn(e); }
  finally { chiudiEbook(ebook); a.via(); }
  if (n) annuncia(n === 1 && lista.length === 1 ? "Trovata nel libro!" : `${n} frasi trovate nel libro`);
  return n;
}

function nuovoAppunto(l, cap, tipo) {
  return modificaAppunto(appuntoNuovo({ libro: l.id, capitolo: cap, tipo }), { nuovo: true });
}

/* Incolla: un testo lungo può diventare più appunti, uno per paragrafo */
const paragrafi = (t) => t.split(/\n\s*\n+/).map((x) => x.trim()).filter(Boolean);
async function incolla(l, cap) {
  let testo = "";
  try { testo = await navigator.clipboard.readText(); } catch (e) { /* permesso negato: si incolla a mano */ }
  const p = pannello("Incolla", `<form class="modulo"><label>Testo<textarea name="testo" rows="8" placeholder="Incolla qui">${pulito(testo)}</textarea></label>
    <fieldset class="segmenti"><legend>Che cos'è?</legend>${[["sottolineatura", "Frasi del libro"], ["nota", "Note mie"], ["riassunto", "Riassunto"]].map(([v, t], i) => `<label><input type="radio" name="tipo" value="${v}" ${i ? "" : "checked"}><span>${t}</span></label>`).join("")}</fieldset>
    <label class="spunta"><input type="checkbox" name="dividi" checked><span></span></label>
    <button type="submit" class="tasto grande">Salva</button></form>`);
  const m = p.dentro.querySelector("form"), e = m.elements;
  const conta = () => {
    const n = paragrafi(e.testo.value).length, riga = m.querySelector(".spunta");
    riga.hidden = n < 2 || e.tipo.value === "riassunto";
    riga.querySelector("span").textContent = `Dividi in ${n} appunti, uno per paragrafo`;
    cresci(e.testo);
  };
  m.oninput = conta;
  conta();
  if (!testo) e.testo.focus();
  m.onsubmit = async (ev) => {
    ev.preventDefault();
    const t = e.testo.value.trim();
    if (!t) return annuncia("Non c'è niente da salvare");
    try {
      if (e.tipo.value === "riassunto") {
        const vecchio = APPUNTI.find((x) => x.libro === l.id && x.tipo === "riassunto" && x.capitolo === cap);
        await salvaRiassunto(l, cap, vecchio && vecchio.testo.trim() ? vecchio.testo.trim() + "\n\n" + t : t);
        return p.chiudi([]);
      }
      const pezzi = e.dividi.checked ? paragrafi(t) : [t];
      const lista = pezzi.map((x, i) => appuntoNuovo({ libro: l.id, capitolo: cap, tipo: e.tipo.value, testo: x, data: new Date(Date.now() + i).toISOString() }));
      await salvaAppunti(lista);
      p.chiudi(lista);
    } catch (err) { annuncia("Non riesco a salvare: forse il telefono è pieno"); }
  };
  const lista = await p.esito;
  if (lista && lista.length && lista[0].tipo === "sottolineatura" && CON_FILE.has(l.id)) await ritrova(l, lista);
  return lista;
}

/* ---------- Impostare i capitoli a mano ---------- */
async function pannelloCapitoli(l) {
  const p = pannello("Capitoli", `<form class="modulo">
    <div class="quanti-capitoli"><label>Quanti sono?<input type="number" name="n" min="1" max="300" inputmode="numeric" placeholder="12"></label><button type="button" class="tasto chiaro" data-a="crea">Crea</button></div>
    <label>Uno per riga: puoi incollare l'indice<textarea name="elenco" rows="12" placeholder="Capitolo 1&#10;Capitolo 2">${pulito(l.capitoli.map((c) => c.titolo).join("\n"))}</textarea></label>
    <p class="tenue">Se togli un capitolo, i suoi appunti passano in “Tutto il libro”: non si perde nulla.</p>
    <button type="submit" class="tasto grande">Salva i capitoli</button></form>`);
  const m = p.dentro.querySelector("form");
  m.querySelector("[data-a=crea]").onclick = () => {
    const n = Math.min(300, Math.max(0, Math.floor(Number(m.elements.n.value))));
    if (!n) return annuncia("Scrivi un numero");
    const righe = m.elements.elenco.value.split("\n").filter((x) => x.trim());
    while (righe.length < n) righe.push("Capitolo " + (righe.length + 1));
    m.elements.elenco.value = righe.slice(0, Math.max(n, righe.length)).join("\n");
  };
  m.onsubmit = async (e) => {
    e.preventDefault();
    const righe = m.elements.elenco.value.split("\n").map((x) => x.trim().slice(0, 400)).filter(Boolean).slice(0, 1000);
    const liberi = l.capitoli.slice(), stessoNumero = righe.length === l.capitoli.length;
    // prima chi ha lo stesso nome, poi (se il numero non cambia) chi è nello stesso posto: così si può anche rinominare
    const scelti = righe.map((t) => { const i = liberi.findIndex((c) => c && c.titolo === t); if (i < 0) return null; const c = liberi[i]; liberi[i] = null; return c; });
    const nuovi = righe.map((t, i) => {
      let c = scelti[i];
      if (!c && stessoNumero && liberi[i]) { c = liberi[i]; liberi[i] = null; }
      return c ? { ...c, titolo: t } : { id: nuovoId("c") + i, titolo: t, parte: "", href: "", sez: -1, minore: false };
    });
    const resta = new Set(nuovi.map((c) => c.id));
    const persi = appuntiDi(l.id).filter((a) => a.capitolo && !resta.has(a.capitolo));
    const conRiassunto = appuntiDi(l.id).some((a) => a.tipo === "riassunto" && !a.capitolo);
    persi.forEach((a, i) => {
      if (a.tipo === "riassunto" && (conRiassunto || persi.slice(0, i).some((x) => x.tipo === "riassunto"))) a.tipo = "nota";
      a.capitolo = "";
    });
    try { l.capitoli = nuovi; await salvaAppunti(persi); await salvaLibro(l); p.chiudi(true); } catch (err) { annuncia("Non riesco a salvare, riprova"); }
  };
  return p.esito;
}

/* ---------- Menu del libro ---------- */
async function menuLibro(l) {
  const p = pannello(l.titolo, `<div class="voci">
    <button type="button" data-a="modifica">${icona("matita")}Modifica scheda e copertina</button>
    <button type="button" data-a="capitoli">${icona("foglio")}Imposta i capitoli</button>
    <button type="button" data-a="condividi">${icona("condividi")}Condividi gli appunti</button>
    ${CON_FILE.has(l.id) ? `<button type="button" data-a="file">${icona("occhio")}Togli l'ebook (gli appunti restano)</button>` : ""}
    <button type="button" data-a="cancella" class="pericolo">${icona("cestino")}Cancella il libro</button></div>`, "basso");
  p.dentro.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b) p.chiudi(b.dataset.a); });
  const a = await p.esito;
  if (a === "modifica") { if (await schedaLibro(l)) { if (l.stato === "finito" && !l.catturato) return finisci(l); mostra(); } }
  else if (a === "capitoli") { if (await pannelloCapitoli(l)) mostraCapitoli(l); }
  else if (a === "condividi") condividi(l);
  else if (a === "file") {
    if (await dialogo({ testo: "Tolgo l'ebook dal telefono? Appunti, capitoli e segno restano: potrai ricollegarlo.", scelte: [["Lascialo", false], ["Sì, toglilo", true]] })) {
      try { await togliFile(l.id); mostra(); } catch (e) { annuncia("Non ci sono riuscito, riprova"); }
    }
  } else if (a === "cancella") {
    const n = appuntiDi(l.id).length;
    if (!await dialogo({ testo: `Cancello “${l.titolo}”${n ? ` e ${n === 1 ? "il suo appunto" : "i suoi " + n + " appunti"}` : ""}? Non si può annullare.`, scelte: [["No, torna indietro", false], ["Sì, cancella", true]], pericolo: true })) return;
    try { await cancellaLibro(l.id); vai("libreria", true); annuncia("Libro cancellato"); } catch (e) { annuncia("Non ci sono riuscito, riprova"); }
  }
}

/* ---------- Condividere gli appunti come testo ---------- */
function testoAppunti(l) {
  const noti = new Set(l.capitoli.map((c) => c.id)), suoi = appuntiDi(l.id).filter((a) => a.testo.trim());
  const blocco = (titolo, lista) => {
    if (!lista.length) return "";
    const r = lista.find((a) => a.tipo === "riassunto");
    return `\n## ${titolo}\n` + (r ? `\n${r.testo.trim()}\n` : "") + inOrdine(lista.filter((a) => a !== r)).map((a) =>
      a.tipo === "sottolineatura" ? `\n> ${a.testo.replace(/\n/g, "\n> ")}\n${a.commento ? `\n${a.commento}\n` : ""}` : `\n- ${a.testo}\n`).join("");
  };
  return `# ${l.titolo}\n${l.autore}\n` + blocco("Tutto il libro", suoi.filter((a) => !a.capitolo || !noti.has(a.capitolo)))
    + l.capitoli.map((c) => blocco(c.titolo, suoi.filter((a) => a.capitolo === c.id))).join("");
}
async function condividi(l) {
  if (!appuntiDi(l.id).some((a) => a.testo.trim())) return annuncia("Non ci sono ancora appunti");
  const testo = testoAppunti(l);
  if (navigator.share) {
    try { return await navigator.share({ title: l.titolo, text: testo }); } catch (e) { if (e.name === "AbortError") return; }
  }
  scarica(new Blob([testo], { type: "text/markdown" }), "Appunti - " + l.titolo.replace(/[^\p{L}\p{N} ]/gu, "").slice(0, 60) + ".md");
  annuncia("Appunti salvati nei Download");
}
