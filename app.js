/* ---------- Pagine, menu a ventaglio e avvio ---------- */
const SEZIONI = [["libreria", "carte", "Libreria"], ["appunti", "piuma", "Appunti"], ["aggiungi", "piu", "Aggiungi"], ["pokedex", "impronta", "Pokédex"], ["altro", "ingranaggio", "Altro"]];
const PAGINE = { libreria: paginaLibreria, appunti: paginaAppunti, pokedex: paginaPokedex, altro: paginaAltro, libro: paginaLibro };
const scuro = window.matchMedia("(prefers-color-scheme: dark)");

function applicaTema() {
  const t = stato.tema === "auto" ? (scuro.matches ? "scuro" : "chiaro") : stato.tema;
  document.documentElement.dataset.tema = t;
  if (lettura) vestiLettore();
  else document.querySelector('meta[name="theme-color"]').content = t === "scuro" ? "#160a29" : "#ffe9a8";
}
scuro.addEventListener("change", applicaTema);

/* L'indirizzo dice dove siamo (#libro/l-123): così il tasto indietro del telefono funziona */
const dove = () => (location.hash.slice(1) || "libreria").split("/");
let passi = 0, giraDa = null;
function vai(pagina, alPosto = false) {
  if (location.hash === "#" + pagina) return mostra();
  if (alPosto) { history.replaceState(null, "", "#" + pagina); cambiaPagina(); }
  else { passi++; location.hash = "#" + pagina; }
}
function indietro() {
  if (passi > 0) { passi--; history.back(); }
  else vai(dove()[0] === "leggi" ? "libro/" + dove()[1] : "libreria", true);
}

// Scrive la pagina sullo schermo
function mostra() {
  const [pagina, id, altro] = dove(), m = document.getElementById("schermo");
  cartaViva = null;
  if (pagina === "leggi") { m.innerHTML = ""; document.body.dataset.pagina = "leggi"; return apriLettore(id, altro); }
  if (!Object.hasOwn(PAGINE, pagina)) return vai("libreria", true);
  document.body.dataset.pagina = pagina;
  PAGINE[pagina](m, id);
  if (dove()[0] !== pagina) return;   // la pagina ha mandato altrove
  riempiCopertine(m);
  m.querySelectorAll("[data-scrivi]").forEach((e) => scrivi(e, e.dataset.scrivi));
  document.querySelectorAll("#ventaglio button").forEach((b) => b.setAttribute("aria-current", b.dataset.sezione === pagina ? "page" : "false"));
}
let ultimaPagina = null;
async function cambiaPagina() {
  await salvaSospesi();
  chiudiVentaglio();
  document.querySelectorAll("dialog[open]:not(.cattura):not(.dialogo-attesa)").forEach((d) => d.close());
  const adesso = location.hash, carta = giraDa;
  giraDa = null;
  if (adesso === ultimaPagina) return;
  ultimaPagina = adesso;
  const cambia = () => {
    chiudiLettore();
    mostra();
    window.scrollTo(0, 0);
    if (!carta) entrano(document.getElementById("schermo"));
  };
  if (carta) await giraCarta(carta, cambia); else await conOmbra(cambia);
  // se nel frattempo è stata chiesta un'altra pagina
  if (location.hash !== adesso) cambiaPagina();
}
window.addEventListener("hashchange", () => { if (!ombraInCorso) cambiaPagina(); });

/* ---------- La palla che apre il ventaglio ---------- */
const ventaglio = () => document.getElementById("ventaglio");
function apriVentaglio() {
  const v = ventaglio(), p = document.getElementById("palla");
  v.hidden = false;
  p.setAttribute("aria-expanded", "true");
  p.setAttribute("aria-label", "Chiudi il menu");
  document.body.classList.add("ventaglio-aperto");
  vibra(12);
  muovi(p.firstElementChild, [{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], 420);
  v.querySelectorAll("button").forEach((b, i) => {
    const s = getComputedStyle(b);
    muovi(b, [{ transform: `translate(calc(-50% - ${s.getPropertyValue("--dx")}), calc(-50% - ${s.getPropertyValue("--dy")})) scale(.2)`, opacity: 0 }, { transform: "translate(-50%,-50%)", opacity: 1 }], 330, { delay: i * 28, fill: "backwards", easing: MOLLA });
  });
}
function chiudiVentaglio() {
  const v = ventaglio(), p = document.getElementById("palla");
  if (v.hidden) return;
  v.hidden = true;
  p.setAttribute("aria-expanded", "false");
  p.setAttribute("aria-label", "Apri il menu");
  document.body.classList.remove("ventaglio-aperto");
}
function preparaVentaglio() {
  document.getElementById("palla").innerHTML = PALLA;
  document.getElementById("palla").onclick = () => ventaglio().hidden ? apriVentaglio() : chiudiVentaglio();
  // la palla sta nell'angolo in basso a destra: le sezioni si aprono a quarto di cerchio, da sinistra fino in alto
  ventaglio().innerHTML = SEZIONI.map(([id, i, nome], k) => {
    const angolo = (180 - k * 22.5) * Math.PI / 180, raggio = 232;
    return `<button type="button" data-sezione="${id}" style="--dx:${Math.round(Math.cos(angolo) * raggio)}px;--dy:${Math.round(-Math.sin(angolo) * raggio)}px"><i>${icona(i)}</i>${nome}</button>`;
  }).join("");
  ventaglio().onclick = (e) => {
    const b = e.target.closest("[data-sezione]");
    if (b && b.dataset.sezione === "aggiungi") { chiudiVentaglio(); return aggiungi(); }
    if (b && location.hash !== "#" + b.dataset.sezione) return vai(b.dataset.sezione);
    chiudiVentaglio();
  };
}

/* ---------- Tocchi ---------- */
const AZIONI = {
  aggiungi, kindle: guidaKindle, copia: salvaCopia, svuota, indietro, dex: () => vai("pokedex"),
  leggi: (id) => vai("leggi/" + id), apri: (id) => vai("libro/" + id),
  finito: (id) => finisci(libroDi(id)),
  inizia: async (id) => { const l = libroDi(id); cambiaStato(l, "lettura"); l.ultimo = Date.now(); await salvaLibro(l); stato.filtro = "lettura"; salvaStato(); mostra(); annuncia(`${nomeCompagno(l)} legge con te!`); },
  capitoli: async (id) => { const l = libroDi(id); if (await pannelloCapitoli(l)) mostraCapitoli(l); },
  minori: (id) => { mostraMinori = !mostraMinori; mostraCapitoli(libroDi(id)); },
  menuLibro: (id) => menuLibro(libroDi(id))
};
// Dopo una modifica si ridisegna solo l'elenco che si sta guardando
function rinfrescaAppunti() {
  const [pagina, id] = dove();
  if (pagina === "libro") mostraCapitoli(libroDi(id)); else if (pagina === "appunti") elencoAppunti();
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  const d = b.dataset, l = libroDi(dove()[1]);
  if (d.fai) { vibra(); return AZIONI[d.fai](d.id); }
  if (d.libro) { vibra(); giraDa = b; return vai("libro/" + d.libro); }
  if (d.filtro) {
    stato.filtro = d.filtro;
    salvaStato();
    vibra();
    document.querySelectorAll("[data-filtro]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    const c = document.getElementById("cerca-libro");
    if (c) c.value = "";
    mostraMazzo("");
    return entrano(document.querySelector(".mazzo"));
  }
  if (d.appunto) { const a = APPUNTI.find((x) => x.id === d.appunto); await salvaSospesi(); if (a && await modificaAppunto(a)) rinfrescaAppunti(); return; }
  if (d.preferito) {
    const a = APPUNTI.find((x) => x.id === d.preferito);
    if (!a) return;
    a.preferito = !a.preferito;
    b.setAttribute("aria-pressed", a.preferito);
    vibra();
    muovi(b, [{ transform: "scale(1.6)" }, { transform: "none" }], 300, { easing: MOLLA });
    return salvaAppunti([a]).catch(() => annuncia("Non riesco a salvare"));
  }
  if (d.dex) { vibra(); return schedaDex(d.dex); }
  if (d.nuovo && l) {
    const cap = b.closest(".capitolo").dataset.cap;
    await salvaSospesi();
    if (await (d.nuovo === "incolla" ? incolla(l, cap) : nuovoAppunto(l, cap, d.nuovo))) rinfrescaAppunti();
    return;
  }
  if (b.classList.contains("testa") && l) {
    const s = b.closest(".capitolo"), cap = s.dataset.cap, apri = !aperti.has(cap);
    vibra();
    b.setAttribute("aria-expanded", apri);
    if (apri) { aperti.add(cap); riempiCapitolo(s, l); entrano(s.querySelector(".corpo")); }
    else { aperti.delete(cap); await salvaSospesi(); s.querySelector(".corpo").innerHTML = ""; }
  }
});

/* ---------- Avvio ---------- */
async function avvia() {
  applicaTema();
  preparaVentaglio();
  preparaLettore();
  document.querySelector("#ombra .muso").innerHTML = FANTASMINO;
  try {
    await caricaTutto();
    await caricaElencoFile();
  } catch (e) {
    console.error(e);
    document.getElementById("schermo").innerHTML = `<div class="vuoto">${figura(GENGAR)}<p>Non riesco ad aprire l'archivio del telefono. Chiudi e riapri l'app; se succede ancora, controlla di non essere in navigazione in incognito.</p></div>`;
    return;
  }
  ultimaPagina = location.hash;
  mostra();
  entrano(document.getElementById("schermo"));
  // chiede al telefono di non cancellare i dati da solo quando manca spazio
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ("serviceWorker" in navigator) {
    const prima = navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (prima) annuncia("C'è una versione nuova: chiudi e riapri l'app"); });
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}
avvia();
