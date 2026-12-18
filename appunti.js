/* ---------- Tutti gli appunti insieme, e il Pokédex ---------- */
const cercaAppunti = { testo: "", libro: "", colore: -1, cuore: false, quanti: 40 };

// Ogni giorno una sottolineatura diversa, la stessa per tutto il giorno
function ricordoDelGiorno() {
  const lista = APPUNTI.filter((a) => a.tipo === "sottolineatura" && a.testo.length > 30).sort((a, b) => a.id.localeCompare(b.id));
  return lista.length ? lista[parseInt(impronta(giorno()), 36) % lista.length] : null;
}
function paginaAppunti(m) {
  const pieni = APPUNTI.filter((a) => a.testo.trim());
  if (!pieni.length) {
    m.innerHTML = `<h1 class="insegna">Appunti</h1><div class="vuoto">${figura(92)}<p>Qui si raccolgono le tue frasi e le tue note. Ancora nessuna: nemmeno un'ombra.</p>
      <button type="button" class="tasto" data-fai="kindle">${icona("kindle")}Importa dal Kindle</button></div>`;
    return;
  }
  const r = ricordoDelGiorno();
  if (cercaAppunti.libro && !libroDi(cercaAppunti.libro)) cercaAppunti.libro = "";
  const conAppunti = LIBRI.filter((l) => pieni.some((a) => a.libro === l.id)).sort((a, b) => a.titolo.localeCompare(b.titolo));
  m.innerHTML = `<h1 class="insegna">Appunti</h1>
    ${r ? `<section class="ricordo"><div class="chi">${figura(93)}</div><b class="targhetta">Ti ricordi?</b><p>“${pulito(r.testo.slice(0, 420))}${r.testo.length > 420 ? "…" : ""}”</p><button type="button" class="tasto vuoto" data-fai="apri" data-id="${r.libro}">${pulito(libroDi(r.libro)?.titolo || "")}${icona("freccia")}</button></section>` : ""}
    <label class="campo-cerca">${icona("lente")}<input type="search" id="cerca-appunti" placeholder="Cerca una parola" value="${pulito(cercaAppunti.testo)}" autocomplete="off"><span class="solo-voce">Cerca</span></label>
    <div class="setaccio"><select id="filtro-libro" aria-label="Libro"><option value="">Tutti i libri</option>${conAppunti.map((l) => `<option value="${l.id}" ${l.id === cercaAppunti.libro ? "selected" : ""}>${pulito(l.titolo.slice(0, 50))}</option>`).join("")}</select>
      ${COLORI.map((c, i) => `<button type="button" class="pallino" data-fc="${i}" style="--c:${c.colore}" aria-label="Solo ${c.nome.toLowerCase()}" aria-pressed="${cercaAppunti.colore === i}"></button>`).join("")}
      <button type="button" class="pallino cuore" data-fc="cuore" aria-label="Solo preferiti" aria-pressed="${cercaAppunti.cuore}">${icona("cuore")}</button></div>
    <div id="elenco-appunti"></div>`;
  const c = cercaAppunti;
  document.getElementById("cerca-appunti").oninput = (e) => { c.testo = e.target.value; c.quanti = 40; elencoAppunti(); };
  document.getElementById("filtro-libro").onchange = (e) => { c.libro = e.target.value; c.quanti = 40; elencoAppunti(); };
  m.querySelector(".setaccio").addEventListener("click", (e) => {
    const b = e.target.closest("[data-fc]");
    if (!b) return;
    if (b.dataset.fc === "cuore") c.cuore = !c.cuore; else c.colore = c.colore === Number(b.dataset.fc) ? -1 : Number(b.dataset.fc);
    c.quanti = 40;
    vibra();
    m.querySelectorAll("[data-fc]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.fc === "cuore" ? c.cuore : Number(x.dataset.fc) === c.colore));
    elencoAppunti();
  });
  elencoAppunti();
}
function elencoAppunti() {
  const dove = document.getElementById("elenco-appunti"), c = cercaAppunti, q = semplice(c.testo);
  if (!dove) return;
  const lista = APPUNTI.filter((a) => a.testo.trim() && (!c.libro || a.libro === c.libro) && (c.colore < 0 || (a.tipo !== "riassunto" && a.colore === c.colore)) && (!c.cuore || a.preferito)
    && (!q || semplice(a.testo + " " + a.commento).includes(q))).sort((a, b) => b.data.localeCompare(a.data));
  dove.innerHTML = lista.slice(0, c.quanti).map((a) => appuntoHtml(a, true)).join("") || `<p class="vuoto-testo">Nessun appunto così.</p>`;
  if (lista.length > c.quanti) {
    dove.insertAdjacentHTML("beforeend", `<button type="button" class="tasto vuoto">Mostra altri (${lista.length - c.quanti})</button>`);
    dove.lastElementChild.onclick = () => { c.quanti += 60; elencoAppunti(); };
  }
}

/* ---------- Pokédex ---------- */
let filtroDex = "tutti";
const numeroDex = (n) => "N." + String(n).padStart(n > 999 ? 4 : 3, "0");
function casellaDex(n, presi, sotto) {
  const quanti = presi.get(n), visto = presi.has(n);
  return `<button type="button" data-dex="${n}" class="${visto ? "" : "ignoto"}"><small>${sotto || numeroDex(n)}</small>${figura(n, "", { pigra: true })}<b>${visto ? POKEMON[n] : "???"}</b>${quanti > 1 ? `<em>×${quanti}</em>` : ""}</button>`;
}
function paginaPokedex(m) {
  const presi = catturati(), tot = Object.keys(POKEMON).length;
  const finiti = LIBRI.filter((l) => l.stato === "finito"), anno = giorno().slice(0, 4);
  const dati = [[finiti.length, "finiti"], [finiti.filter((l) => l.finito.startsWith(anno)).length, "nel " + anno], [APPUNTI.filter((a) => a.testo.trim()).length, "appunti"], [new Set(LIBRI.map((l) => l.lingua)).size, "lingue"]];
  const guardiani = Object.values(GENERI), nuovi = SELVATICI.filter((n) => presi.has(n)).length;
  m.innerHTML = `<h1 class="insegna">Pokédex</h1>
    <div class="conteggi">${dati.map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join("")}</div>
    <div class="esp dex-totale"><em>DEX</em><i><u style="transform:scaleX(${(presi.size / tot).toFixed(3)})"></u></i><b>${presi.size}/${tot}</b></div>
    <h2 class="sezione-dex">Guardiani dei generi <small>${guardiani.filter((g) => presi.has(g.pokemon)).length + 1}/${guardiani.length + 1}</small></h2>
    <p class="tenue">Arrivano la prima volta che finisci un libro del loro genere. Gengar c'è da subito.</p>
    <div class="dex">${casellaDex(GENGAR, presi, "Mascotte")}${guardiani.map((g) => casellaDex(g.pokemon, presi, g.nome)).join("")}</div>
    <h2 class="sezione-dex">Pokémon selvatici <small>${nuovi}/${SELVATICI.length}</small></h2>
    <p class="tenue">Dal secondo libro dello stesso genere, ogni libro finito ne porta uno a sorpresa.</p>
    <div class="filtri" role="group" aria-label="Quali Pokémon">${[["tutti", "Tutti"], ["presi", "Presi"], ["mancano", "Da trovare"]].map(([k, t]) => `<button type="button" data-filtro-dex="${k}" aria-pressed="${filtroDex === k}">${t}</button>`).join("")}</div>
    <div class="dex" id="selvatici"></div>`;
  mostraSelvatici(presi);
  m.querySelector("[data-filtro-dex]").parentElement.onclick = (e) => {
    const b = e.target.closest("[data-filtro-dex]");
    if (!b) return;
    filtroDex = b.dataset.filtroDex;
    vibra();
    m.querySelectorAll("[data-filtro-dex]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    mostraSelvatici(catturati());
  };
}
function mostraSelvatici(presi) {
  const dove = document.getElementById("selvatici");
  const lista = SELVATICI.filter((n) => filtroDex === "tutti" || (filtroDex === "presi") === presi.has(n));
  dove.innerHTML = lista.map((n) => casellaDex(n, presi)).join("") || `<p class="vuoto-testo">${filtroDex === "presi" ? "Ancora nessuno: il primo arriva dal secondo libro di un genere." : "Li hai presi tutti!"}</p>`;
}
function schedaDex(n) {
  n = Number(n);
  const suoi = LIBRI.filter((l) => l.catturato && presoDi(l) === n), g = genereDelGuardiano(n);
  if (n === GENGAR) {
    const p = pannello("Gengar", `<div class="ritratto">${figura(n, "fluttua")}</div><p class="centro">La tua mascotte: ti accompagna da sempre, in ogni libro.</p>`);
    return p.esito;
  }
  if (!suoi.length) {
    return dialogo({ testo: g ? `È ancora un'ombra… Ama i libri di ${g.nome.toLowerCase()}. Finiscine uno e lo incontrerai.` : "È ancora un'ombra… Appare a sorpresa quando finisci un libro di un genere che hai già incontrato.", scelte: [["Lo troverò", true]] });
  }
  const p = pannello(POKEMON[n], `<div class="ritratto">${figura(n, "respira")}</div>${g ? `<p class="centro tenue">Guardiano dei libri di ${g.nome.toLowerCase()}</p>` : ""}<h3>Catturato leggendo</h3><div class="mazzo">${suoi.map((l) => cartaHtml(l)).join("")}</div>`);
  riempiCopertine(p.dentro);
  p.dentro.addEventListener("click", (e) => { const b = e.target.closest("[data-libro]"); if (b) { e.stopPropagation(); p.chiudi(); vai("libro/" + b.dataset.libro); } });
}

/* ---------- Altro: copie, aspetto, ricominciare ---------- */
function paginaAltro(m) {
  const quando = !stato.ultimaCopia ? "Non hai ancora una copia." : "Ultima copia: " + (stato.ultimaCopia === giorno() ? "oggi" : dataBella(stato.ultimaCopia));
  m.innerHTML = `<h1 class="insegna">Altro</h1>
    <section class="blocco"><h2>${icona("kindle")}Kindle</h2><p>Porta qui le sottolineature che hai fatto sul Kindle.</p><button type="button" class="tasto grande" data-fai="kindle">Importa le sottolineature</button></section>
    <section class="blocco"><h2>${icona("scudo")}Copia di sicurezza</h2><p>Libri e appunti vivono solo in questo telefono. Se cancelli i dati di Chrome spariscono: con una copia li riprendi.</p><p class="tenue">${quando}</p>
      <button type="button" class="tasto grande" data-fai="copia">Salva una copia</button><label class="tasto chiaro file">Riprendi da una copia<input type="file" id="riprendi" accept=".json,application/json,text/plain,application/octet-stream"></label>
      <p class="tenue">Gli ebook non sono nella copia, perché pesano troppo: tieni i file originali. Ricollegandoli torna tutto al suo posto.</p></section>
    <section class="blocco"><h2>${icona("luna")}Aspetto</h2><fieldset class="segmenti"><legend>Colori</legend>${[["auto", "Come il telefono"], ["chiaro", "Giorno"], ["scuro", "Notte"]].map(([v, t]) => `<label><input type="radio" name="tema" value="${v}" ${stato.tema === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</fieldset>
      <label class="spunta"><input type="checkbox" id="vibra" ${stato.vibra ? "checked" : ""}><span>Piccole vibrazioni</span></label></section>
    <section class="blocco"><h2>${icona("cestino")}Ricominciare</h2><p class="tenue" id="spazio"></p><button type="button" class="tasto rosso" data-fai="svuota">Cancella tutto</button></section>
    <p class="tenue centro note-finali">Progetto personale e senza scopo di lucro. I personaggi appartengono ai rispettivi proprietari; le immagini arrivano da PokéAPI. Lettore basato su foliate-js, titoli in Lilita One.</p>`;
  m.querySelectorAll("[name=tema]").forEach((r) => (r.onchange = () => { stato.tema = r.value; salvaStato(); applicaTema(); }));
  document.getElementById("vibra").onchange = (e) => { stato.vibra = e.target.checked; salvaStato(); vibra(20); };
  document.getElementById("riprendi").onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) riprendi(f); };
  if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(({ usage }) => {
    const s = document.getElementById("spazio");
    if (s) s.textContent = `L'app occupa circa ${Math.max(1, Math.round((usage || 0) / 1e6))} MB.`;
  }).catch(() => {});
}
async function salvaCopia() {
  try {
    await salvaSospesi();
    const prima = stato.ultimaCopia;
    stato.ultimaCopia = giorno();
    try { scarica(await creaCopia(), "segnalibro-copia-" + giorno() + ".json"); } catch (e) { stato.ultimaCopia = prima; throw e; }
    salvaStato();
    annuncia("Copia salvata nei Download");
    if (location.hash === "#altro" && !document.querySelector("dialog[open]")) paginaAltro(document.getElementById("schermo"));
  } catch (e) { console.warn(e); annuncia("Copia non riuscita, riprova"); }
}
async function riprendi(file) {
  let dati;
  try { dati = leggiCopia(JSON.parse(await file.text())); }
  catch (e) { return dialogo({ testo: "Questo file non è una copia di Segnalibro, oppure è rovinato. Non ho cambiato nulla.", scelte: [["Ho capito", true]] }); }
  const si = await dialogo({ testo: `La copia contiene ${quanti(dati.libri.length, "libro", "libri")} e ${quanti(dati.appunti.length, "appunto", "appunti")}. ${LIBRI.length ? "Prende il posto di quello che c'è adesso." : ""}`, scelte: [["Annulla", false], ["Riprendi la copia", true]], pericolo: LIBRI.length > 0 });
  if (!si) return;
  const a = attesa("Rimetto tutto a posto…");
  try { await applicaCopia(dati); } catch (e) { console.warn(e); a.via(); return dialogo({ testo: "Non ci sono riuscito: forse il telefono è pieno. Non ho cambiato nulla.", scelte: [["Ho capito", true]] }); }
  a.via();
  applicaTema();
  vai("libreria");
  annuncia("Bentornato! È tornato tutto");
}
async function svuota() {
  if (!LIBRI.length && !APPUNTI.length) return annuncia("È già tutto vuoto");
  const primo = await dialogo({ testo: `Vuoi cancellare ${quanti(LIBRI.length, "libro", "libri")}, ${quanti(APPUNTI.length, "appunto", "appunti")} e gli ebook?`, scelte: [["No, torna indietro", false], ["Prima salva una copia", "copia"], ["Sì, cancella", true]], pericolo: true });
  if (primo === "copia") { await salvaCopia(); return svuota(); }
  if (!primo) return;
  // l'ordine è scambiato: due tocchi veloci nello stesso punto non cancellano nulla
  if (!await dialogo({ testo: "Sei proprio sicuro? Senza una copia non si torna indietro.", scelte: [["Sì, cancella tutto", true], ["No, ci ripenso", false]], pericolo: true })) return;
  try { await svuotaTutto(); } catch (e) { return annuncia("Non ci sono riuscito, riprova"); }
  applicaTema();
  vai("libreria");
  annuncia("Fatto: si riparte da zero");
}
