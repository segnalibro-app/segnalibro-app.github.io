/* ---------- Libreria: la scena di Gengar e le carte dei libri ---------- */
const TIPI_EBOOK = ".epub,.mobi,.azw,.azw3,.prc,application/epub+zip,application/x-mobipocket-ebook,application/vnd.amazon.ebook,application/octet-stream";
const percento = (l) => Math.round(l.avanzamento * 100);
const barraEsp = (l) => `<span class="esp" role="img" aria-label="Letto al ${percento(l)} per cento"><em>ESP</em><i><u style="transform:scaleX(${l.avanzamento.toFixed(3)})"></u></i><b>${percento(l)}%</b></span>`;

// Cielo, astro, nebbia e colline: cambiano con l'ora
const scenaHtml = (dentro) => `<section class="scena ${momento()}">
  <div class="astro"></div><div class="stelle">${Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37 + 9) % 100}%;top:${(i * 23 + 4) % 58}%;animation-delay:${(i % 7) * -.6}s"></i>`).join("")}</div>
  <svg class="colline" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><path class="dietro" d="M0 62 46 40l20 14 38-34 30 30 44-22 34 26 52-40 34 34 40-18 62 30v60H0z"/><path class="davanti" d="M0 92c60-26 110-20 170-8s150 12 230-14v50H0z"/></svg>
  <div class="lucciole">${Array.from({ length: 9 }, (_, i) => `<i style="left:${(i * 41 + 7) % 92}%;top:${30 + (i * 29) % 55}%;animation-delay:${i * -1.3}s;animation-duration:${6 + (i % 4) * 1.7}s"></i>`).join("")}</div>
  <div class="nebbia uno"></div><div class="nebbia due"></div>${dentro}</section>`;

// Il nome del compagno, finché non lo incontri è un'ombra
const nomeCompagno = (l) => conosciuto(compagnoDi(l)) ? POKEMON[compagnoDi(l)] : "Un'ombra misteriosa";
const GIORNI_BREVI = ["D", "L", "M", "M", "G", "V", "S"];

// Il percorso: serie di giorni, libri dell'anno, Pokédex e la settimana
function percorsoHtml() {
  const anno = giorno().slice(0, 4), presi = catturati(), tot = Object.keys(POKEMON).length;
  const fatti = new Set(stato.giorni), serie = serieGiorni();
  const settimana = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  return `<section class="percorso">
    <div class="tessere">
      <div class="fiamma"><b>${serie}</b><span>${serie === 1 ? "giorno" : "giorni"} di fila</span></div>
      <div><b>${LIBRI.filter((l) => l.stato === "finito" && l.finito.startsWith(anno)).length}</b><span>finiti nel ${anno}</span></div>
      <button type="button" data-fai="dex"><b>${presi.size}<small>/${tot}</small></b><span>Pokédex</span></button>
    </div>
    <div class="settimana" role="img" aria-label="Giorni in cui hai letto questa settimana">${settimana.map((d, i) => `<span class="${fatti.has(giorno(d)) ? "letto" : ""} ${i === 6 ? "oggi" : ""}"><i></i>${GIORNI_BREVI[d.getDay()]}</span>`).join("")}</div>
    <div class="esp lunga" aria-hidden="true"><em>DEX</em><i><u style="transform:scaleX(${(presi.size / tot).toFixed(3)})"></u></i></div>
  </section>`;
}
// I guardiani ancora nascosti: per incontrarli basta finire un libro del loro genere
function ombreHtml() {
  const presi = catturati(), nascosti = Object.values(GENERI).filter((g) => !presi.has(g.pokemon));
  if (!nascosti.length) {
    const mancano = SELVATICI.filter((n) => !presi.has(n)).length;
    return `<section class="ombre"><h2>Tutti i guardiani sono tuoi!</h2><p class="tenue">${mancano ? `Ogni libro finito porta un Pokémon selvatico: ne mancano ${mancano}.` : "Hai completato il Pokédex. Leggendo ancora, la squadra cresce."}</p></section>`;
  }
  return `<section class="ombre"><h2>Ombre da scoprire</h2><p class="tenue">Finisci il primo libro di un genere per incontrare il suo guardiano.</p>
    <div class="fila">${nascosti.map((g) => `<button type="button" data-dex="${g.pokemon}" style="--g:${g.colore}">${figura(g.pokemon, "sagoma")}<span>${g.nome}</span></button>`).join("")}</div></section>`;
}

function cartaHtml(l, i = 0) {
  const n = appuntiDi(l.id).filter((a) => a.testo.trim()).length;
  return `<button type="button" class="carta olo" data-libro="${l.id}" style="--g:${genereDi(l).colore}" aria-label="${pulito(l.titolo)}">
    ${copertinaHtml(l)}<span class="riflesso"></span>
    <span class="dati"><b>${pulito(l.titolo)}</b><small>${pulito(l.autore)}</small>
    <span class="segni"><em>${l.lingua === "altro" ? "??" : l.lingua.toUpperCase()}</em>${n ? `<em>${icona("piuma")}${n}</em>` : ""}${CON_FILE.has(l.id) ? `<em>${icona("occhio")}</em>` : ""}</span></span>
    ${l.stato === "lettura" ? barraEsp(l) : ""}${l.catturato ? `<span class="preso">${PALLA}</span>` : ""}</button>`;
}

function paginaLibreria(m) {
  const corso = LIBRI.filter((l) => l.stato === "lettura").sort((a, b) => b.ultimo - a.ultimo)[0];
  if (!LIBRI.length) {
    m.innerHTML = scenaHtml(`<div class="protagonista solo">${figura(GENGAR, "fluttua")}</div>`) + `
      <div class="fumetto"><b class="targhetta">Gengar</b><p data-scrivi="Gheh-heh… la tua libreria è vuota. Portami un libro e gli troverò un compagno!"></p></div>
      <div class="pila avvio"><button type="button" class="tasto grande" data-fai="aggiungi">${icona("piu")}Aggiungi il primo libro</button>
      <button type="button" class="tasto chiaro" data-fai="kindle">${icona("kindle")}Importa le sottolineature del Kindle</button></div>
      <section class="come"><h2>Come funziona</h2>
        <ol><li>${icona("piu")}<span><b>Aggiungi un libro</b>con l'ebook, cercando il titolo o a mano.</span></li>
        <li>${icona("piuma")}<span><b>Leggi e annota</b>frasi, note e riassunti, capitolo per capitolo.</span></li>
        <li>${PALLA}<span><b>Finisci e cattura</b>il primo libro di un genere porta il suo guardiano, gli altri un Pokémon a sorpresa.</span></li></ol></section>
      ${ombreHtml()}`;
    return;
  }
  const battuta = corso
    ? (corso.avanzamento > .9 ? "Manca pochissimo… prepara la Poké Ball!" : aCaso(FRASI[momento()]))
    : "Nessun libro iniziato. Ne scegliamo uno?";
  m.innerHTML = scenaHtml(corso
    ? `<div class="protagonista">${figura(GENGAR, "fluttua")}</div><div class="in-mano">${cartaHtml(corso)}</div>`
    : `<div class="protagonista solo">${figura(GENGAR, "fluttua")}</div>`) + `
    <div class="fumetto"><b class="targhetta">Gengar</b><p data-scrivi="${pulito(battuta)}"></p>
      ${corso ? `<button type="button" class="tasto" data-fai="${CON_FILE.has(corso.id) ? "leggi" : "apri"}" data-id="${corso.id}">${icona("freccia")}${CON_FILE.has(corso.id) ? "Continua a leggere" : "Apri gli appunti"}</button>` : ""}</div>
    ${percorsoHtml()}
    ${ombreHtml()}
    <h2 class="titolo-libreria">La tua libreria</h2>
    <div class="filtri" role="group" aria-label="Quali libri">${Object.entries(STATI).map(([k, v]) =>
      `<button type="button" data-filtro="${k}" aria-pressed="${stato.filtro === k}">${v}<em>${LIBRI.filter((l) => l.stato === k).length}</em></button>`).join("")}</div>
    ${LIBRI.length > 5 ? `<label class="campo-cerca">${icona("lente")}<input type="search" id="cerca-libro" placeholder="Cerca tra i tuoi libri" autocomplete="off"><span class="solo-voce">Cerca</span></label>` : ""}
    <div class="mazzo"></div>`;
  cartaViva = m.querySelector(".in-mano .olo");
  mostraMazzo("");
  const cerca = document.getElementById("cerca-libro");
  if (cerca) cerca.oninput = () => mostraMazzo(cerca.value);
}
function mostraMazzo(testo) {
  const mazzo = document.querySelector(".mazzo"), q = semplice(testo);
  if (!mazzo) return;
  const lista = LIBRI.filter((l) => q ? semplice(l.titolo + " " + l.autore).includes(q) : l.stato === stato.filtro)
    .sort((a, b) => stato.filtro === "finito" && !q ? b.finito.localeCompare(a.finito) : b.ultimo - a.ultimo);
  mazzo.innerHTML = lista.map(cartaHtml).join("") || `<p class="vuoto-testo">${q ? "Nessun libro con questo nome." : { lettura: "Non stai leggendo nulla.", leggere: "Nessun libro in attesa.", finito: "Il primo libro finito arriverà presto!" }[stato.filtro]}</p>`;
  riempiCopertine(mazzo);
}

/* ---------- Aggiungere un libro ---------- */
async function aggiungi() {
  const p = pannello("Aggiungi un libro", `<div class="bivio">
    <label class="strada file" style="--g:#e5277f">${figura(133)}<span><b>Ho l'ebook</b><small>EPUB, MOBI o AZW3: compilo tutto io. Puoi sceglierne più di uno.</small></span><input type="file" accept="${TIPI_EBOOK}" multiple></label>
    <button type="button" class="strada" data-a="cerca" style="--g:#12a9b8">${figura(137)}<span><b>Cerco il titolo</b><small>Trovo io copertina e autore.</small></span></button>
    <button type="button" class="strada" data-a="mano" style="--g:#f5a300">${figura(175)}<span><b>Scrivo a mano</b><small>Per i libri introvabili.</small></span></button></div>`);
  entrano(p.dentro.firstElementChild);
  p.dentro.querySelector("input").onchange = (e) => { const f = [...e.target.files]; if (f.length) p.chiudi(f); };
  p.dentro.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b) p.chiudi(b.dataset.a); });
  const scelta = await p.esito;
  if (!scelta) return;
  if (Array.isArray(scelta)) return aggiungiFile(scelta);
  const libro = libroVuoto();
  let copertina;
  if (scelta === "cerca") {
    const x = await pannelloRicerca("Che libro è?");
    if (!x) return;
    Object.assign(libro, { titolo: x.titolo, autore: x.autore, genere: x.genere });
    if (x.grande) copertina = await scaricaCopertina(x.grande).catch(() => undefined);
  }
  if (await schedaLibro(libro, { nuovo: true, copertina })) dopoAggiunta(libro);
}
function dopoAggiunta(libro) {
  vibra([10, 40, 10]);
  if (libro.stato === "finito") return finisci(libro);
  stato.filtro = libro.stato;
  salvaStato();
  vai("libro/" + libro.id);
  annuncia(`${nomeCompagno(libro)} ti farà compagnia!`);
}

async function aggiungiFile(files) {
  const a = attesa("Apro l'ebook…");
  let aggiunti = 0, ultimo = null, doppi = 0;
  const falliti = [];
  for (const [i, file] of files.entries()) {
    if (files.length > 1) a.testo(`Apro l'ebook ${i + 1} di ${files.length}…`);
    let esame = null;
    try {
      esame = await esaminaEbook(file);
      const gia = LIBRI.find((l) => l.impronta === esame.impronta);
      if (gia && CON_FILE.has(gia.id)) { doppi++; ultimo = gia; continue; }
      if (gia) { await attaccaEbook(gia, file, esame); ultimo = gia; aggiunti++; continue; }
      const libro = Object.assign(libroVuoto(), { titolo: esame.titolo.slice(0, 400), autore: esame.autore.slice(0, 300), lingua: esame.lingua, genere: esame.genere });
      if (files.length === 1) {
        a.via();
        if (!await schedaLibro(libro, { nuovo: true, copertina: esame.copertina || undefined })) return;
        await attaccaEbook(libro, file, esame);
        return dopoAggiunta(libro);
      }
      if (esame.copertina) await salvaCopertina(libro, esame.copertina);
      await attaccaEbook(libro, file, esame);
      ultimo = libro;
      aggiunti++;
    } catch (e) {
      console.warn(e);
      falliti.push([file.name, e instanceof NonLeggibile ? e.message : "Non sono riuscito a salvarlo: forse il telefono è pieno."]);
    } finally { chiudiEbook(esame?.ebook); }
  }
  a.via();
  if (files.length === 1) {
    if (falliti.length) return dialogo({ testo: falliti[0][1], scelte: [["Ho capito", true]] });
    vai("libro/" + ultimo.id);
    return annuncia(doppi ? "Questo ebook c'è già" : "Ebook ricollegato");
  }
  stato.filtro = "leggere";
  salvaStato();
  vai("libreria");
  await dialogo({
    testo: `${quanti(aggiunti, "libro aggiunto", "libri aggiunti")}.` + (doppi ? ` ${doppi} c'erano già.` : "") + (falliti.length ? ` Non ho potuto aprire: ${falliti.map((f) => f[0]).join(", ").slice(0, 300)}.` : ""),
    scelte: [["Ottimo", true]]
  });
}
// Copre lo schermo mentre si lavora su un file
function attesa(testo) {
  const f = document.createElement("dialog");
  f.className = "dialogo-attesa";
  f.innerHTML = `<div class="attesa">${PALLA}<p>${pulito(testo)}</p></div>`;
  f.addEventListener("cancel", (e) => e.preventDefault());
  document.body.append(f);
  f.showModal();
  return { testo: (t) => (f.querySelector("p").textContent = t), via: () => { if (f.open) f.close(); f.remove(); } };
}

/* ---------- Libro finito: si cattura il compagno ---------- */
async function finisci(libro) {
  cambiaStato(libro, "finito");
  // il Pokémon si sceglie prima di segnare il libro: così conta se il guardiano del genere manca ancora
  const preda = libro.catturato ? null : scegliPreda(libro);
  if (preda) { libro.catturato = true; libro.preso = preda.n; }
  libro.ultimo = Date.now();
  await salvaLibro(libro);
  segnaGiorno();
  if (preda) await cattura(libro, preda);
  stato.filtro = "finito";
  salvaStato();
  vai("libro/" + libro.id);
}
