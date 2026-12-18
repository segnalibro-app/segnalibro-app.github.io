/* ---------- Movimento ----------
   Si muovono solo posizione, grandezza e trasparenza: il telefono non fatica.
   Chi ha chiesto "riduci animazioni" vede tutto fermo. */
const menoMoto = window.matchMedia("(prefers-reduced-motion: reduce)");
const SVELTA = "cubic-bezier(.2,.8,.2,1)";
const MOLLA = "cubic-bezier(.3,1.6,.5,1)";

const aspetta = (ms) => new Promise((ok) => setTimeout(ok, menoMoto.matches ? 0 : ms));
// Anima e aspetta la fine. Se lo schermo è spento i fotogrammi si fermano: il tempo massimo evita blocchi
function muovi(elemento, passi, durata, altro = {}) {
  if (menoMoto.matches || !elemento) return Promise.resolve();
  const a = elemento.animate(passi, { duration: durata, easing: SVELTA, ...altro });
  return Promise.race([a.finished.catch(() => {}), new Promise((ok) => setTimeout(() => { if (a.playState === "running") a.finish(); ok(); }, durata + (altro.delay || 0) + 120))]);
}
function vibra(ritmo = 8) {
  if (stato.vibra && navigator.vibrate) navigator.vibrate(ritmo);
}
const icona = (nome) => `<svg class="icona" aria-hidden="true"><use href="#i-${nome}"/></svg>`;

/* ---------- L'ombra che copre lo schermo tra una pagina e l'altra ---------- */
let ombraInCorso = false;
async function conOmbra(cambia) {
  if (menoMoto.matches || ombraInCorso || document.hidden) return cambia();
  ombraInCorso = true;
  const o = document.getElementById("ombra");
  const macchia = o.querySelector(".macchia"), muso = o.querySelector(".muso");
  o.hidden = false;
  try {
    muovi(muso, [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "scale(1)" }], 200, { delay: 60, fill: "both", easing: MOLLA });
    await muovi(macchia, [{ transform: "scale(0)" }, { transform: "scale(1)" }], 250, { fill: "both", easing: "cubic-bezier(.5,0,.6,1)" });
    cambia();
    await aspetta(40);
    muovi(muso, [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.35)" }], 190, { fill: "both" });
    await muovi(o, [{ opacity: 1 }, { opacity: 0 }], 240, { easing: "ease-out" });
  } finally {
    o.hidden = true;
    o.querySelectorAll("*").forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
    ombraInCorso = false;
  }
}

// I pezzi della pagina entrano uno dopo l'altro
function entrano(dove, scelta = ":scope > *") {
  if (menoMoto.matches) return;
  [...dove.querySelectorAll(scelta)].filter((e) => !e.matches(".scena")).slice(0, 12).forEach((e, i) =>
    muovi(e, [{ opacity: 0, transform: "translateY(22px) rotate(-.6deg)" }, { opacity: 1, transform: "none" }], 340, { delay: i * 38, fill: "backwards" }));
}

/* ---------- Riflesso olografico: segue il dito e l'inclinazione del telefono ---------- */
let cartaViva = null;
function inclina(carta, x, y) {   // x e y da -1 a 1
  carta.style.setProperty("--x", x.toFixed(3));
  carta.style.setProperty("--y", y.toFixed(3));
}
document.addEventListener("pointermove", (e) => {
  const c = e.target.closest && e.target.closest(".olo");
  if (!c || menoMoto.matches) return;
  const r = c.getBoundingClientRect();
  inclina(c, ((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
}, { passive: true });
let attesaGiro = false;
window.addEventListener("deviceorientation", (e) => {
  if (!cartaViva || attesaGiro || menoMoto.matches || e.gamma === null) return;
  attesaGiro = true;
  requestAnimationFrame(() => {
    attesaGiro = false;
    if (cartaViva && cartaViva.isConnected) inclina(cartaViva, Math.max(-1, Math.min(1, e.gamma / 28)), Math.max(-1, Math.min(1, (e.beta - 45) / 28)));
  });
});

// La carta toccata vola al centro e si gira, poi appare la pagina del libro
async function giraCarta(carta, cambia) {
  if (menoMoto.matches || !carta || document.hidden || ombraInCorso) return cambia();
  ombraInCorso = true;
  const r = carta.getBoundingClientRect();
  const c = carta.cloneNode(true);
  c.removeAttribute("id");
  c.classList.add("in-volo");
  c.style.cssText += `;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  const velo = document.createElement("div");
  velo.className = "velo-volo";
  document.body.append(velo, c);
  try {
    const dx = innerWidth / 2 - (r.left + r.width / 2), dy = innerHeight * .36 - (r.top + r.height / 2);
    const g = Math.min(1.5, (innerWidth * .56) / r.width);
    muovi(velo, [{ opacity: 0 }, { opacity: 1 }], 260, { fill: "forwards" });
    await muovi(c, [
      { transform: "perspective(900px) rotateY(0)" },
      { transform: `perspective(900px) translate(${dx}px,${dy}px) scale(${g}) rotateY(90deg)` }
    ], 300, { fill: "forwards", easing: "cubic-bezier(.5,0,.7,.6)" });
    cambia();
    c.remove();
    const nuova = document.querySelector(".scheda-libro .libro-vetrina");
    if (nuova) muovi(nuova, [{ transform: "perspective(900px) rotateY(-90deg) scale(1.08)" }, { transform: "none" }], 380, { easing: MOLLA });
    await muovi(velo, [{ opacity: 1 }, { opacity: 0 }], 220);
  } finally { c.remove(); velo.remove(); ombraInCorso = false; }
}

/* ---------- Testo che si scrive da solo ---------- */
function scrivi(elemento, testo) {
  clearInterval(elemento.orologio);
  if (menoMoto.matches || document.hidden) { elemento.textContent = testo; return; }
  // il testo intero c'è da subito (invisibile): il riquadro non cambia grandezza e chi usa la voce lo sente tutto
  elemento.innerHTML = `<span></span><span class="invisibile"></span>`;
  const [visto, resto] = elemento.children;
  let i = 0;
  resto.textContent = testo;
  elemento.orologio = setInterval(() => {
    if (!elemento.isConnected) return clearInterval(elemento.orologio);
    i += 2;
    visto.textContent = testo.slice(0, i);
    resto.textContent = testo.slice(i);
    if (i >= testo.length) clearInterval(elemento.orologio);
  }, 24);
}

/* ---------- Dialogo da videogioco ----------
   scelte: [["Sì", true], ["No", false]]. Restituisce il valore scelto, o undefined se si chiude. */
function dialogo({ testo, scelte = [["Va bene", true]], chi = GENGAR, nome, pericolo = false }) {
  return new Promise((risposta) => {
    const f = document.createElement("dialog");
    f.className = "dialogo" + (pericolo ? " pericolo" : "");
    f.innerHTML = `<div class="chi">${figura(chi)}</div>
      <div class="battuta"><b class="targhetta">${pulito(nome || POKEMON[chi])}</b><p></p>
      <div class="scelte">${scelte.map(([t], i) => `<button type="button" data-n="${i}">${icona("freccia")}${pulito(t)}</button>`).join("")}</div></div>`;
    let chiuso = false;
    const chiudi = async (valore) => {
      if (chiuso) return;
      chiuso = true;
      await muovi(f, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(40px)" }], 150, { fill: "forwards" });
      f.close();
      f.remove();
      risposta(valore);
    };
    f.addEventListener("click", (e) => {
      const b = e.target.closest("[data-n]");
      if (b) { vibra(); chiudi(scelte[Number(b.dataset.n)][1]); }
    });
    f.addEventListener("cancel", (e) => { e.preventDefault(); chiudi(undefined); });
    f.addEventListener("close", () => chiudi(undefined));
    document.body.append(f);
    f.showModal();
    scrivi(f.querySelector("p"), testo);
    muovi(f.querySelector(".chi"), [{ transform: "translateY(70%) scale(.7)" }, { transform: "none" }], 420, { easing: MOLLA });
    muovi(f.querySelector(".battuta"), [{ opacity: 0, transform: "translateY(60px)" }, { opacity: 1, transform: "none" }], 260);
  });
}

/* ---------- Pannello grande, per scrivere e scegliere ---------- */
function pannello(titolo, html, classe = "") {
  const f = document.createElement("dialog");
  f.className = "pannello " + classe;
  f.innerHTML = `<header><h2 tabindex="-1" autofocus>${pulito(titolo)}</h2><button type="button" class="tondo" data-chiudi aria-label="Chiudi">${icona("chiudi")}</button></header><div class="dentro">${html}</div>`;
  let chiuso = false, fine;
  const esito = new Promise((ok) => (fine = ok));
  const chiudi = async (valore) => {
    if (chiuso) return;
    chiuso = true;
    await muovi(f, [{ transform: "none" }, { transform: "translateY(100%)" }], 190, { fill: "forwards", easing: "ease-in" });
    f.close();
    f.remove();
    fine(valore);
  };
  f.addEventListener("click", (e) => { if (e.target === f || e.target.closest("[data-chiudi]")) chiudi(); });
  f.addEventListener("cancel", (e) => { if (e.target === f) { e.preventDefault(); chiudi(); } });
  f.addEventListener("close", () => chiudi());
  document.body.append(f);
  f.showModal();
  muovi(f, [{ transform: "translateY(100%)" }, { transform: "none" }], 300);
  return { el: f, dentro: f.querySelector(".dentro"), chiudi, esito };
}

/* ---------- Cartello in alto, come il nome di un luogo nei giochi ---------- */
function annuncia(testo, azione) {
  document.querySelectorAll(".cartello").forEach((e) => e.remove());
  const a = document.createElement("div");
  a.className = "cartello";
  a.setAttribute("role", "status");
  a.innerHTML = `<span>${pulito(testo)}</span>`;
  if (azione) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = azione[0];
    b.onclick = () => { a.remove(); azione[1](); };
    a.append(b);
  }
  const aperti = document.querySelectorAll("dialog[open]");
  (aperti[aperti.length - 1] || document.body).append(a);
  muovi(a, [{ transform: "translateX(-110%)" }, { transform: "none" }], 320, { easing: MOLLA });
  setTimeout(() => muovi(a, [{ transform: "none" }, { transform: "translateX(-110%)" }], 220, { fill: "forwards" }).then(() => a.remove()), azione ? 6500 : 2600);
}

function scintille(dove, quante = 14) {
  if (menoMoto.matches) return;
  for (let i = 0; i < quante; i++) {
    const s = document.createElement("i");
    s.className = "scintilla";
    s.style.background = ["#ffd21f", "#ff5fa8", "#1fd1c1", "#fff"][i % 4];
    dove.append(s);
    const a = (i / quante) * Math.PI * 2, d = 70 + Math.random() * 80;
    muovi(s, [{ transform: "translate(-50%,-50%) scale(1.2) rotate(0)", opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.2) rotate(200deg)`, opacity: 0 }], 800).then(() => s.remove());
  }
}

/* ---------- La cattura: quando un libro è finito ---------- */
async function cattura(libro, scelta) {
  const chi = scelta.n;
  const g = genereDelGuardiano(chi);
  const arriva = scelta.guardiano ? `Hai finito “${libro.titolo}”! Il guardiano dei libri di ${g.nome.toLowerCase()} appare…` : `Hai finito “${libro.titolo}”! Un Pokémon selvatico appare…`;
  const fine = scelta.guardiano ? `${POKEMON[chi]} è tuo! Ora ti segue in ogni libro di ${g.nome.toLowerCase()}.`
    : scelta.nuovo ? `Hai preso ${POKEMON[chi]}! È nuovo nel tuo Pokédex.` : `Hai preso ${POKEMON[chi]}! Ne avevi già uno: ora sono una squadra.`;
  const f = document.createElement("dialog");
  f.className = "cattura";
  f.style.setProperty("--g", scelta.guardiano ? genereDi(libro).colore : "#12a3a6");
  f.innerHTML = `<div class="raggi"></div><div class="campo">${figura(chi, "preda")}<div class="lancio">${PALLA}</div></div><p class="grido"></p><p class="sotto">Tocca per continuare</p>`;
  document.body.append(f);
  f.showModal();
  let via = false, saltato;
  const salto = new Promise((ok) => (saltato = ok));
  const tocca = new Promise((ok) => {
    const tocco = () => { if (via) ok(); else saltato(); };
    f.addEventListener("click", tocco);
    f.addEventListener("cancel", (e) => { e.preventDefault(); tocco(); });
  });
  const preda = f.querySelector(".preda"), lancio = f.querySelector(".lancio"), campo = f.querySelector(".campo");
  const scena = async () => {
    scrivi(f.querySelector(".grido"), arriva);
    await muovi(preda, [{ transform: "translateY(50px) scale(.4)", filter: "brightness(0)" }, { transform: "none", filter: "brightness(0)", offset: .7 }, { transform: "none", filter: "none" }], 1100);
    await aspetta(500);
    await muovi(lancio, [{ transform: "translate(-45vw,42vh) scale(.6) rotate(0)", opacity: 1 }, { transform: "translate(-12vw,-20vh) scale(1) rotate(400deg)", opacity: 1, offset: .6 }, { transform: "none", opacity: 1 }], 620, { easing: "ease-in", fill: "forwards" });
    vibra(30);
    scintille(campo, 10);
    await muovi(preda, [{ transform: "none", filter: "brightness(3)", opacity: 1 }, { transform: "scale(0)", filter: "brightness(6)", opacity: .6 }], 360, { fill: "forwards", easing: "ease-in" });
    for (let i = 0; i < 3; i++) {
      await aspetta(260);
      vibra(12);
      await muovi(lancio, [{ transform: "none" }, { transform: "rotate(-22deg) translateX(-8px)" }, { transform: "rotate(20deg) translateX(8px)" }, { transform: "none" }], 360);
    }
  };
  if (!menoMoto.matches) await Promise.race([scena(), salto]);
  via = true;
  // stato finale, uguale anche per chi salta l'animazione
  f.querySelectorAll(".preda, .lancio").forEach((e) => e.getAnimations({ subtree: true }).forEach((a) => a.cancel()));
  f.classList.add("presa");
  vibra([20, 60, 40]);
  scintille(campo, 18);
  muovi(preda, [{ transform: "scale(.2)", opacity: 0 }, { transform: "none", opacity: 1 }], 480, { easing: MOLLA });
  scrivi(f.querySelector(".grido"), fine);
  await tocca;
  await muovi(f, [{ opacity: 1 }, { opacity: 0 }], 200, { fill: "forwards" });
  f.close();
  f.remove();
}
