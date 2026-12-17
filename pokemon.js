/* ---------- Compagni di lettura ----------
   Le immagini NON sono in questo progetto: l'app le scarica dalla raccolta
   pubblica PokéAPI e poi le tiene nel telefono. Se non arrivano, al loro posto
   c'è il fantasmino disegnato qui sotto. Progetto amatoriale, senza legami con i proprietari. */
const FIGURE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/";
const GENGAR = 94;

const POKEMON = {
  65: "Alakazam", 196: "Espeon", 52: "Meowth", 479: "Rotom", 493: "Arceus", 384: "Rayquaza",
  3: "Venusaur", 778: "Mimikyu", 149: "Dragonite", 801: "Magearna", 448: "Lucario", 143: "Snorlax",
  92: "Gastly", 93: "Haunter", 94: "Gengar", 25: "Pikachu", 133: "Eevee", 197: "Umbreon",
  131: "Lapras", 151: "Mew", 199: "Slowking", 137: "Porygon", 6: "Charizard", 249: "Lugia"
};

const GENERI = {
  saggistica: { nome: "Saggistica", pokemon: 65, colore: "#f5a300" },
  psicologia: { nome: "Psicologia", pokemon: 196, colore: "#f255a4" },
  economia: { nome: "Economia", pokemon: 52, colore: "#c79a2e" },
  scienza: { nome: "Scienza e tecnologia", pokemon: 479, colore: "#ff6a3d" },
  filosofia: { nome: "Filosofia", pokemon: 493, colore: "#8d99ae" },
  storia: { nome: "Storia", pokemon: 384, colore: "#12a866" },
  romanzo: { nome: "Romanzo", pokemon: 3, colore: "#2bb3a3" },
  giallo: { nome: "Giallo e horror", pokemon: 778, colore: "#7a4fd0" },
  fantasy: { nome: "Fantasy", pokemon: 149, colore: "#3f7bff" },
  fantascienza: { nome: "Fantascienza", pokemon: 801, colore: "#d4487c" },
  biografia: { nome: "Biografia", pokemon: 448, colore: "#2d8fd6" },
  altro: { nome: "Altro", pokemon: 143, colore: "#4b8a9c" }
};
const genereDi = (libro) => GENERI[libro.genere] || GENERI.altro;
const compagnoDi = (libro) => libro.compagno || genereDi(libro).pokemon;

// Indovina il genere dalle etichette scritte nel file o trovate online
const PAROLE = [
  ["fantascienza", /fantascien|science fiction|sci-fi|distop/i], ["fantasy", /fantasy/i],
  ["giallo", /giall|thriller|horror|myster|crime|detective|noir/i], ["psicologia", /psicolog|psycholog|self-help|auto-?aiuto|crescita personale|benessere/i],
  ["economia", /econom|business|finan|management|marketing|investiment/i], ["filosofia", /filosof|philosoph/i],
  ["biografia", /biogra|memoir|autobiogr/i], ["storia", /\bstoria\b|\bhistory\b|storic[io] e|politica e attualit/i],
  ["scienza", /scien|tecnolog|technolog|computer|informatica|matematic|fisica|medicin/i],
  ["saggistica", /sagg|nonfiction|non-fiction|essay|politic|social|religio|arte/i],
  ["romanzo", /romanz|fiction|narrativ|novel|letterat|classic|literature/i]
];
const INVENTATE = ["fantascienza", "fantasy", "giallo", "romanzo"];
function indovinaGenere(etichette) {
  const t = [].concat(etichette || []).join(" | ");
  // "Social classes -- Fiction" è un romanzo, non un saggio: nelle storie inventate l'argomento non conta
  const inventata = /romanz|narrativ|\bnovel|(?<!non[- ]?)\bfiction/i.test(t);
  const trovato = PAROLE.find(([g, p]) => (!inventata || INVENTATE.includes(g)) && p.test(t));
  return trovato ? trovato[0] : "altro";
}

/* Il fantasmino-segnalibro: un nastro con occhi e ghigno. Disegno originale, è anche l'icona dell'app */
const FANTASMINO = `<svg class="fantasmino" viewBox="0 0 120 140" aria-hidden="true">
  <path d="M22 34 14 8l24 13C44 17 52 15 60 15s16 2 22 6l24-13-8 26c4 7 6 15 6 24v72L60 104 16 130V58c0-9 2-17 6-24z" fill="#7b4fe0" stroke="#1d0b38" stroke-width="6" stroke-linejoin="round"/>
  <path d="M30 50l24 11c-2 10-9 14-15 12s-11-11-9-23zM90 50 66 61c2 10 9 14 15 12s11-11 9-23z" fill="#ff3b5c"/>
  <circle cx="43" cy="63" r="3.4" fill="#1d0b38"/><circle cx="77" cy="63" r="3.4" fill="#1d0b38"/>
  <path d="M30 80c18 9 42 9 60 0-3 14-14 21-30 21S33 94 30 80z" fill="#fff" stroke="#1d0b38" stroke-width="4" stroke-linejoin="round"/>
  <path d="M46 85v13M60 87v14M74 85v13" stroke="#1d0b38" stroke-width="3"/></svg>`;

function figura(numero, classe = "") {
  const n = Object.hasOwn(POKEMON, numero) ? numero : GENGAR;
  return `<span class="figura ${classe}"><img src="${FIGURE}${n}.png" crossorigin="anonymous" alt="${POKEMON[n]}" draggable="false" decoding="async"></span>`;
}
// Se un'immagine non arriva, entra in scena il fantasmino
document.addEventListener("error", (e) => {
  const i = e.target;
  if (i.tagName === "IMG" && i.parentElement && i.parentElement.classList.contains("figura")) i.parentElement.innerHTML = FANTASMINO;
}, true);

// La palla dell'app: guscio viola, occhio al centro
const PALLA = `<svg class="palla" viewBox="0 0 100 100" aria-hidden="true">
  <circle cx="50" cy="50" r="46" fill="#fff" stroke="#1d0b38" stroke-width="7"/>
  <path d="M4.500 50a45.500 45.500 0 0 1 91 0z" fill="#e5277f" stroke="#1d0b38" stroke-width="7"/>
  <path d="M20 34c4-9 11-15 20-18" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".75"/>
  <path d="M4 50h92" stroke="#1d0b38" stroke-width="9"/>
  <circle cx="50" cy="50" r="15" fill="#fff" stroke="#1d0b38" stroke-width="7"/><circle class="luce" cx="50" cy="50" r="6" fill="#ffd21f"/></svg>`;

/* ---------- Le frasi di Gengar ---------- */
const FRASI = {
  mattina: ["Buongiorno! Io di solito a quest'ora dormo.", "Il sole… che fastidio. Meglio un libro all'ombra."],
  giorno: ["Una pagina alla volta, come un'ombra.", "Che capitolo divoriamo oggi?"],
  sera: ["L'ora perfetta per leggere.", "Le ombre si allungano: è il mio momento."],
  notte: ["Ancora un capitolo? Io non lo dico a nessuno.", "Di notte i libri fanno più paura. Gheh-heh!"]
};
function momento() {
  const o = new Date().getHours();
  return o < 6 ? "notte" : o < 11 ? "mattina" : o < 18 ? "giorno" : o < 22 ? "sera" : "notte";
}
const aCaso = (l) => l[Math.floor(Math.random() * l.length)];
