/* ---------- Copertine e ricerca online ----------
   Escono dal telefono solo le parole che cerchi. */
function copertinaHtml(libro, classe = "") {
  const pronta = VISTE.get(libro.id);
  return `<span class="copertina ${classe}" data-copertina="${libro.copertina ? libro.id : ""}" style="--g:${genereDi(libro).colore}">
    <span class="disegnata">${FANTASMINO}<b>${pulito(libro.titolo)}</b><i>${pulito(libro.autore)}</i></span>
    ${pronta && libro.copertina ? `<img src="${pronta}" alt="">` : ""}</span>`;
}
// Le immagini arrivano dall'archivio un attimo dopo
function riempiCopertine(dove = document) {
  dove.querySelectorAll("[data-copertina]").forEach(async (e) => {
    if (!e.dataset.copertina || e.querySelector("img")) return;
    const url = await indirizzoCopertina(e.dataset.copertina).catch(() => "");
    if (!url || e.querySelector("img")) return;
    const i = new Image();
    i.alt = "";
    i.src = url;
    e.append(i);
  });
}

async function prendi(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(10000), referrerPolicy: "no-referrer", credentials: "omit" });
  if (!r.ok) throw new Error("risposta " + r.status);
  return r;
}
async function cercaApple(q) {
  const d = JSON.parse(await (await prendi("https://itunes.apple.com/search?country=IT&media=ebook&limit=12&term=" + encodeURIComponent(q))).text());
  return d.results.map((x) => ({
    titolo: senzaEdizione(String(x.trackName || "")).titolo, autore: String(x.artistName || ""), genere: indovinaGenere((x.genres || []).filter((g) => g !== "Libri" && g !== "Books")),
    piccola: x.artworkUrl100 ? x.artworkUrl100.replace("100x100bb", "200x200bb") : "", grande: x.artworkUrl100 ? x.artworkUrl100.replace("100x100bb", "900x900bb") : ""
  }));
}
async function cercaOpenLibrary(q) {
  const d = await (await prendi("https://openlibrary.org/search.json?limit=12&lang=it&fields=title,author_name,cover_i,subject&q=" + encodeURIComponent(q))).json();
  return d.docs.map((x) => ({
    titolo: String(x.title || ""), autore: (x.author_name || []).slice(0, 2).join(", "), genere: indovinaGenere((x.subject || []).slice(0, 25)),
    piccola: x.cover_i ? `https://covers.openlibrary.org/b/id/${Number(x.cover_i)}-M.jpg` : "", grande: x.cover_i ? `https://covers.openlibrary.org/b/id/${Number(x.cover_i)}-L.jpg` : ""
  }));
}
async function cercaOnline(q) {
  const esiti = await Promise.allSettled([cercaApple(q), cercaOpenLibrary(q)]);
  if (esiti.every((e) => e.status === "rejected")) throw new Error("niente rete");
  const visti = new Set();
  return esiti.flatMap((e) => e.status === "fulfilled" ? e.value : [])
    .filter((x) => {
      const k = semplice(x.titolo) + "|" + semplice(x.autore).slice(0, 12);
      if (!x.titolo || visti.has(k)) return false;
      visti.add(k);
      return true;
    }).sort((a, b) => !!b.grande - !!a.grande).slice(0, 18);
}
const scaricaCopertina = async (url) => riduci(await (await prendi(url)).blob());

const risultatoHtml = (x, i) => `<button type="button" class="risultato" data-r="${i}">
  <span class="miniatura">${x.piccola ? `<img src="${pulito(x.piccola)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : FANTASMINO}</span>
  <span><b>${pulito(x.titolo)}</b><small>${pulito(x.autore || "Autore sconosciuto")}</small></span></button>`;

/* Pannello di ricerca: restituisce il libro scelto, oppure niente */
async function pannelloRicerca(titolo, iniziale = "") {
  const p = pannello(titolo, `<form class="cerca"><input type="search" name="q" placeholder="Titolo o autore" value="${pulito(iniziale)}" autocomplete="off" enterkeyhint="search"><button class="tasto" type="submit">${icona("lente")}<span class="solo-voce">Cerca</span></button></form>
    <div class="risultati"></div>`);
  const lista = p.dentro.querySelector(".risultati");
  let trovati = [], giro = 0;
  const cerca = async (q) => {
    const mio = ++giro;
    lista.innerHTML = `<div class="attesa">${PALLA}<p>Cerco…</p></div>`;
    try {
      const r = await cercaOnline(q);
      if (mio !== giro) return;
      trovati = r;
      lista.innerHTML = r.length ? r.map(risultatoHtml).join("") : `<p class="vuoto-testo">Nessun libro trovato. Prova con meno parole.</p>`;
      entrano(lista);
    } catch (e) { if (mio === giro) lista.innerHTML = `<p class="vuoto-testo">Non riesco a cercare: controlla internet e riprova.</p>`; }
  };
  p.dentro.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const q = e.target.elements.q.value.trim();
    if (q) { e.target.elements.q.blur(); cerca(q); }
  };
  lista.onclick = (e) => { const b = e.target.closest("[data-r]"); if (b) p.chiudi(trovati[Number(b.dataset.r)]); };
  if (iniziale) cerca(iniziale); else p.dentro.querySelector("input").focus();
  return p.esito;
}

/* ---------- Scheda da compilare: libro nuovo o da correggere ----------
   Restituisce true se è stato salvato. */
async function schedaLibro(libro, { nuovo = false, copertina = undefined } = {}) {
  let immagine = copertina, vista = "";   // undefined: non toccare; null: togli; blob: metti questa
  let genere = libro.genere, compagno = libro.compagno;
  const p = pannello(nuovo ? "Nuovo libro" : "Modifica libro", `
    <form class="modulo">
      <div class="scelta-copertina"><div class="anteprima"></div>
        <div class="pila">
          <button type="button" class="tasto chiaro" data-a="cerca">${icona("lente")}Cerca online</button>
          <label class="tasto chiaro file">${icona("foto")}Dal telefono<input type="file" accept="image/*"></label>
          <button type="button" class="tasto vuoto" data-a="togli">Usa quella disegnata</button>
        </div></div>
      <label>Titolo<input name="titolo" required maxlength="400" value="${pulito(libro.titolo)}" autocomplete="off"></label>
      <label>Autore<input name="autore" maxlength="300" value="${pulito(libro.autore)}" autocomplete="off"></label>
      <div class="due"><label>Lingua<select name="lingua">${Object.entries(LINGUE).map(([k, v]) => `<option value="${k}" ${k === libro.lingua ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label>Stato<select name="stato">${Object.entries({ lettura: "Lo sto leggendo", leggere: "Da leggere", finito: "Finito" }).map(([k, v]) => `<option value="${k}" ${k === libro.stato ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>
      <fieldset><legend>Genere</legend><div class="generi">${Object.entries(GENERI).map(([k, g]) => `<button type="button" data-genere="${k}" style="--g:${g.colore}">${figura(g.pokemon, conosciuto(g.pokemon) ? "" : "sagoma")}<span>${g.nome}</span></button>`).join("")}</div></fieldset>
      <details class="altri-compagni"><summary>Scegli un compagno tra quelli che hai preso</summary><div class="generi">${[...catturati().keys()].sort((a, b) => a - b).map((n) => `<button type="button" data-compagno="${n}">${figura(n, "", { pigra: true })}<span>${POKEMON[n]}</span></button>`).join("")}</div></details>
      <button class="tasto grande" type="submit">${nuovo ? "Aggiungi alla libreria" : "Salva"}</button>
    </form>`);
  const m = p.dentro.querySelector("form");
  const disegna = () => {
    const prova = { ...libro, titolo: m.elements.titolo.value || "Senza titolo", autore: m.elements.autore.value, genere };
    if (immagine !== undefined) prova.copertina = 0;
    const a = p.dentro.querySelector(".anteprima");
    a.innerHTML = copertinaHtml(prova);
    if (immagine) {
      if (vista) URL.revokeObjectURL(vista);
      vista = URL.createObjectURL(immagine);
      a.firstElementChild.insertAdjacentHTML("beforeend", `<img src="${vista}" alt="">`);
    } else riempiCopertine(a);
    p.dentro.querySelectorAll("[data-genere]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.genere === genere));
    p.dentro.querySelectorAll("[data-compagno]").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.compagno) === (compagno || GENERI[genere].pokemon)));
  };
  disegna();
  // porta in vista il genere già scelto
  const scelto = m.querySelector("[data-genere][aria-pressed=true]");
  if (scelto) scelto.parentElement.scrollLeft = scelto.offsetLeft - (scelto.parentElement.clientWidth - scelto.offsetWidth) / 2 - scelto.parentElement.offsetLeft;
  m.elements.titolo.onchange = m.elements.autore.onchange = disegna;
  m.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.genere) { genere = b.dataset.genere; compagno = 0; vibra(); disegna(); }
    else if (b.dataset.compagno) { const n = Number(b.dataset.compagno); compagno = n === GENERI[genere].pokemon ? 0 : n; vibra(); disegna(); }
    else if (b.dataset.a === "togli") { immagine = null; disegna(); }
    else if (b.dataset.a === "cerca") {
      const x = await pannelloRicerca("Cerca la copertina", [m.elements.titolo.value, m.elements.autore.value].join(" ").trim());
      if (!x) return;
      if (!x.grande) return annuncia("Questo libro non ha una copertina online");
      try { immagine = await scaricaCopertina(x.grande); disegna(); } catch (err) { annuncia("Copertina non scaricata, riprova"); }
    }
  });
  m.querySelector("input[type=file]").onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (f) try { immagine = await riduci(f); disegna(); } catch (err) { annuncia("Non riesco a leggere questa immagine"); }
  };
  m.onsubmit = async (e) => {
    e.preventDefault();
    const titolo = m.elements.titolo.value.trim();
    if (!titolo) return annuncia("Scrivi almeno il titolo");
    const prima = { ...libro };
    Object.assign(libro, { titolo, autore: m.elements.autore.value.trim(), lingua: m.elements.lingua.value, genere, compagno });
    if (nuovo || m.elements.stato.value !== libro.stato) cambiaStato(libro, m.elements.stato.value);
    try {
      if (immagine) await salvaCopertina(libro, immagine);
      else if (immagine === null && libro.copertina) await togliCopertina(libro);
      await salvaLibro(libro);
      p.chiudi(true);
    } catch (err) { Object.assign(libro, prima); annuncia("Non riesco a salvare: forse il telefono è pieno"); }
  };
  const esito = await p.esito;
  if (vista) URL.revokeObjectURL(vista);
  return esito === true;
}
