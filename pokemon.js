/* ---------- Compagni di lettura ----------
   Le immagini NON sono in questo progetto: l'app le scarica dalla raccolta
   pubblica PokéAPI e poi le tiene nel telefono. Se non arrivano, al loro posto
   c'è il fantasmino disegnato qui sotto. Progetto amatoriale, senza legami con i proprietari. */
const FIGURE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/";
const ANIMATE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/";
const GENGAR = 94;

// Il Pokédex: numero nazionale e nome. Solo forme base, niente forme regionali
const POKEMON = {
  1: "Bulbasaur", 2: "Ivysaur", 3: "Venusaur", 4: "Charmander", 5: "Charmeleon", 6: "Charizard", 7: "Squirtle", 8: "Wartortle", 9: "Blastoise",
  25: "Pikachu", 26: "Raichu", 35: "Clefairy", 37: "Vulpix", 38: "Ninetales", 39: "Jigglypuff", 52: "Meowth", 54: "Psyduck", 58: "Growlithe", 59: "Arcanine",
  63: "Abra", 64: "Kadabra", 65: "Alakazam", 66: "Machop", 68: "Machamp", 74: "Geodude", 77: "Ponyta", 79: "Slowpoke", 92: "Gastly", 93: "Haunter", 94: "Gengar",
  95: "Onix", 104: "Cubone", 113: "Chansey", 123: "Scyther", 129: "Magikarp", 130: "Gyarados", 131: "Lapras", 132: "Ditto", 133: "Eevee", 134: "Vaporeon",
  135: "Jolteon", 136: "Flareon", 137: "Porygon", 142: "Aerodactyl", 143: "Snorlax", 144: "Articuno", 145: "Zapdos", 146: "Moltres", 147: "Dratini",
  148: "Dragonair", 149: "Dragonite", 150: "Mewtwo", 151: "Mew",
  152: "Chikorita", 155: "Cyndaquil", 158: "Totodile", 172: "Pichu", 175: "Togepi", 179: "Mareep", 181: "Ampharos", 196: "Espeon", 197: "Umbreon",
  199: "Slowking", 200: "Misdreavus", 212: "Scizor", 214: "Heracross", 215: "Sneasel", 227: "Skarmory", 229: "Houndoom", 243: "Raikou", 244: "Entei",
  245: "Suicune", 246: "Larvitar", 247: "Pupitar", 248: "Tyranitar", 249: "Lugia", 250: "Ho-Oh", 251: "Celebi",
  252: "Treecko", 254: "Sceptile", 255: "Torchic", 257: "Blaziken", 258: "Mudkip", 260: "Swampert", 282: "Gardevoir", 302: "Sableye", 303: "Mawile",
  306: "Aggron", 334: "Altaria", 350: "Milotic", 359: "Absol", 371: "Bagon", 373: "Salamence", 374: "Beldum", 376: "Metagross", 380: "Latias",
  381: "Latios", 382: "Kyogre", 383: "Groudon", 384: "Rayquaza", 385: "Jirachi", 386: "Deoxys",
  387: "Turtwig", 390: "Chimchar", 393: "Piplup", 403: "Shinx", 405: "Luxray", 425: "Drifloon", 429: "Mismagius", 442: "Spiritomb", 443: "Gible",
  444: "Gabite", 445: "Garchomp", 447: "Riolu", 448: "Lucario", 470: "Leafeon", 471: "Glaceon", 475: "Gallade", 477: "Dusknoir", 478: "Froslass",
  479: "Rotom", 480: "Uxie", 481: "Mesprit", 482: "Azelf", 483: "Dialga", 484: "Palkia", 485: "Heatran", 487: "Giratina", 488: "Cresselia",
  491: "Darkrai", 492: "Shaymin", 493: "Arceus",
  494: "Victini", 495: "Snivy", 498: "Tepig", 501: "Oshawott", 570: "Zorua", 571: "Zoroark", 607: "Litwick", 609: "Chandelure", 612: "Haxorus",
  635: "Hydreigon", 637: "Volcarona", 638: "Cobalion", 643: "Reshiram", 644: "Zekrom", 646: "Kyurem", 647: "Keldeo", 649: "Genesect",
  650: "Chespin", 653: "Fennekin", 656: "Froakie", 658: "Greninja", 700: "Sylveon", 706: "Goodra", 715: "Noivern", 716: "Xerneas", 717: "Yveltal",
  718: "Zygarde", 719: "Diancie",
  722: "Rowlet", 725: "Litten", 728: "Popplio", 778: "Mimikyu", 785: "Tapu Koko", 789: "Cosmog", 791: "Solgaleo", 792: "Lunala", 800: "Necrozma",
  801: "Magearna", 802: "Marshadow",
  810: "Grookey", 813: "Scorbunny", 816: "Sobble", 887: "Dragapult", 888: "Zacian", 889: "Zamazenta", 890: "Eternatus",
  906: "Sprigatito", 909: "Fuecoco", 912: "Quaxly", 1000: "Gholdengo"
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
// Il compagno che si vede accanto al libro: quello scelto, oppure il guardiano del genere
const compagnoDi = (libro) => libro.compagno || genereDi(libro).pokemon;

/* ---------- Le regole del Pokédex ----------
   - Gengar c'è da subito: è la mascotte.
   - Il primo libro finito di un genere porta il suo guardiano (Saggistica: Alakazam).
   - Dal secondo libro dello stesso genere arriva un Pokémon selvatico a caso, prima quelli mai visti.
   - I guardiani non escono mai a caso: solo leggendo il loro genere. */
const GUARDIANI = new Set(Object.values(GENERI).map((g) => g.pokemon));
const SELVATICI = Object.keys(POKEMON).map(Number).filter((n) => n !== GENGAR && !GUARDIANI.has(n));
const genereDelGuardiano = (n) => Object.values(GENERI).find((g) => g.pokemon === Number(n));
// Libri vecchi, catturati prima di queste regole: avevano preso il loro compagno
const presoDi = (libro) => libro.preso || compagnoDi(libro);
function catturati() {   // numero -> quante volte
  const c = new Map([[GENGAR, 0]]);
  LIBRI.forEach((l) => { if (l.catturato) c.set(presoDi(l), (c.get(presoDi(l)) || 0) + 1); });
  return c;
}
const conosciuto = (n) => catturati().has(Number(n));
function scegliPreda(libro) {
  const presi = catturati(), guardiano = genereDi(libro).pokemon;
  if (!presi.has(guardiano)) return { n: guardiano, guardiano: true, nuovo: true };
  const mai = SELVATICI.filter((n) => !presi.has(n));
  if (mai.length) return { n: aCaso(mai), guardiano: false, nuovo: true };
  return { n: aCaso(SELVATICI), guardiano: false, nuovo: false };
}

// Indovina il genere dalle etichette scritte nel file o trovate online
const PAROLE = [
  ["fantascienza", /fantascien|science fiction|sci-fi|distop/i], ["fantasy", /fantasy/i],
  ["giallo", /giall|thriller|horror|myster|crime|detective|noir/i], ["psicologia", /psicolog|psycholog|self-help|auto-?aiuto|crescita personale|benessere/i],
  ["economia", /econom|business|finan|management|marketing|investiment|negozia/i], ["filosofia", /filosof|philosoph/i],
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

/* Il fantasmino: un nastro con occhi e ghigno. Disegno originale, compare quando manca un'immagine */
const FANTASMINO = `<svg class="fantasmino" viewBox="0 0 120 140" aria-hidden="true">
  <path d="M22 34 14 8l24 13C44 17 52 15 60 15s16 2 22 6l24-13-8 26c4 7 6 15 6 24v72L60 104 16 130V58c0-9 2-17 6-24z" fill="#7b4fe0" stroke="#1d0b38" stroke-width="6" stroke-linejoin="round"/>
  <path d="M30 50l24 11c-2 10-9 14-15 12s-11-11-9-23zM90 50 66 61c2 10 9 14 15 12s11-11 9-23z" fill="#ff3b5c"/>
  <circle cx="43" cy="63" r="3.4" fill="#1d0b38"/><circle cx="77" cy="63" r="3.4" fill="#1d0b38"/>
  <path d="M30 80c18 9 42 9 60 0-3 14-14 21-30 21S33 94 30 80z" fill="#fff" stroke="#1d0b38" stroke-width="4" stroke-linejoin="round"/>
  <path d="M46 85v13M60 87v14M74 85v13" stroke="#1d0b38" stroke-width="3"/></svg>`;

/* Gengar e i guardiani dei generi si muovono davvero (animazioni 3D), gli altri sono illustrazioni ferme.
   Chi ha chiesto "riduci animazioni" vede sempre l'illustrazione ferma. */
const ANIMATI = new Set([GENGAR, ...GUARDIANI]);
const fermi = window.matchMedia("(prefers-reduced-motion: reduce)");
function figura(numero, classe = "", { pigra = false, ferma = false } = {}) {
  const n = Object.hasOwn(POKEMON, numero) ? Number(numero) : GENGAR;
  const vivo = ANIMATI.has(n) && !ferma && !fermi.matches;
  const extra = (pigra ? ' loading="lazy"' : "") + (vivo ? ` class="viva" data-riserva="${FIGURE}${n}.png"` : "");
  return `<span class="figura ${classe}"><img src="${vivo ? ANIMATE + n + ".gif" : FIGURE + n + ".png"}" crossorigin="anonymous" alt="${POKEMON[n]}" draggable="false" decoding="async"${extra}></span>`;
}
// Se l'animazione non arriva si usa l'illustrazione; se manca anche quella, entra in scena il fantasmino
document.addEventListener("error", (e) => {
  const i = e.target;
  if (i.tagName !== "IMG" || !i.parentElement || !i.parentElement.classList.contains("figura")) return;
  if (i.dataset.riserva) { const r = i.dataset.riserva; delete i.dataset.riserva; i.classList.remove("viva"); i.src = r; return; }
  i.parentElement.innerHTML = FANTASMINO;
}, true);
// Le animazioni sono piccole: oltre il triplo diventerebbero sfocate
document.addEventListener("load", (e) => {
  const i = e.target;
  if (i.tagName === "IMG" && i.classList.contains("viva") && i.naturalWidth) {
    i.style.maxWidth = i.naturalWidth * 3.2 + "px";
    i.style.maxHeight = i.naturalHeight * 3.2 + "px";
  }
}, true);

// La palla dell'app: guscio rosa, occhio al centro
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
