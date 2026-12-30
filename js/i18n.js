(function () {
  "use strict";

  var STORAGE_KEY = "taptitaptap-parent";
  var listeners = [];

  var STRINGS = {
    en: {
      pageTitle: "Taptitaptap",
      creditsTitle: "Sound credits – Taptitaptap",
      themes: "Themes",
      playArea: "Play area",
      drawingBoard: "Drawing board",
      drawingColors: "Drawing colors",
      moon: "Moon",
      soundOn: "Sound on",
      soundOff: "Sound off",
      soundHint: "Triple tap to turn sound on or off",
      reset: "Reset",
      resetHint: "Triple tap to reset",
      fullscreen: "Fullscreen",
      fullscreenHint: "Triple tap for fullscreen",
      parentSettings: "Parent settings",
      parentHint: "Triple tap for parent settings",
      language: "Language / Kieli",
      langEn: "English",
      langFi: "Suomi",
      spokenWords: "Spoken words",
      wordsOff: "Off",
      burpFart: "Burp and fart sounds",
      gentle: "Gentle mode",
      gentleHelp: "Vehicles get muddy instead of catching fire, the fire truck washes them, and eaten dinosaurs pop back out.",
      palette: "Drawing palette visible",
      bubbles: "Soap bubbles",
      playTimer: "Play timer",
      timerOff: "Off",
      timer10: "10 min",
      timer20: "20 min",
      timer30: "30 min",
      pinScreen: "Pin screen",
      unpin: "Unpin",
      credits: "Credits",
      close: "Close",
      showTips: "Show tips on startup",
      sleepTitle: "Time to rest",
      sleepHint: "Grown-ups: triple tap the gear to keep playing.",
      splashHintBeforeGear: "Grown-ups: triple tap",
      splashHintAfterGear: "for settings. Triple tap",
      splashHintAfterReset: "to reset,",
      splashHintAfterSound: "for sound.",
      splashLang: "Kieli / Language:",
      splashDontShow: "Don't show again",
      splashLoading: "Loading…",
      farm: "Farm",
      vehicles: "Vehicles",
      construction: "Construction",
      exotic: "Exotic Animals",
      dinosaurs: "Dinosaurs",
      cute: "Cute Animals",
      motherHen: "Mother Hen",
      drawWhite: "White drawing board",
      drawBlack: "Black drawing board",
      bgMusic: "Background music",
      cow: "Cow",
      horse: "Horse",
      sheep: "Sheep",
      pig: "Pig",
      duck: "Duck",
      rooster: "Rooster",
      dog: "Dog",
      cat: "Cat",
      frog: "Frog",
      airplane: "Airplane",
      helicopter: "Helicopter",
      train: "Train",
      firetruck: "Fire truck",
      police: "Police car",
      bus: "Bus",
      crane: "Crane",
      roller: "Road roller",
      excavator: "Excavator",
      bulldozer: "Bulldozer",
      dumptruck: "Dump truck",
      mixer: "Cement mixer",
      parrot: "Parrot",
      monkey: "Monkey",
      elephant: "Elephant",
      lion: "Lion",
      zebra: "Zebra",
      hippo: "Hippo",
      pterodactyl: "Pterodactyl",
      brachiosaurus: "Brachiosaurus",
      stegosaurus: "Stegosaurus",
      trex: "T-Rex",
      triceratops: "Triceratops",
      babydino: "Baby dinosaur",
      bunny: "Bunny",
      puppy: "Puppy",
      kitten: "Kitten",
      panda: "Panda",
      fox: "Fox",
      koala: "Koala",
      sun: "Sun",
      cloud: "Cloud",
      tree: "Tree",
      bush: "Bush",
      light: "Traffic light",
      volcano: "Volcano",
      palm: "Palm tree",
      barn: "Barn",
      garage: "Garage",
      leaf: "Leaf",
      egg: "Dinosaur egg",
      cloudpeek: "Cloud",
      bubble: "Soap bubble",
      colorBlack: "Black",
      colorWhite: "White",
      colorRed: "Red",
      colorOrange: "Orange",
      colorYellow: "Yellow",
      colorGreen: "Green",
      colorBlue: "Blue",
      colorPurple: "Purple",
      colorPink: "Pink",
      colorCyan: "Cyan",
      colorRainbow: "Rainbow",
      creditsBack: "Back to Taptitaptap",
      creditsHeading: "Sound credits",
      creditsIntro: "The game plays only separate sound files. Audio was removed from the animation videos, and the game does not play those videos.",
      creditsGenerated: "Crash, water, chomp, kiss, drop, rain, bubble, and drawing sounds are made in the browser. They do not use extra audio files.",
      creditsHen: "Mother Hen artwork is original and drawn in the browser. Its plop, cheep, cluck, and chiptune background music are synthesised with the Web Audio API. They do not use extra audio files.",
      creditsSpoken: "Spoken object names were made offline with Piper. English uses the <code>en_US-ljspeech-medium</code> voice from the public-domain LJ Speech dataset. Finnish uses the <code>fi_FI-harri-medium</code> voice, whose model card lists a CC0 Finnish dataset. Piper is MIT licensed.",
      creditsFarm: "Farm",
      creditsVehicles: "Vehicles",
      creditsConstruction: "Construction",
      creditsExotic: "Exotic Animals",
      creditsDinosaurs: "Dinosaurs",
      creditsCute: "Cute Animals",
      creditsCuteBody: "Bunny, puppy, kitten, panda, fox, and koala sounds are CC0 1.0 public-domain recordings from <a href=\"https://bigsoundbank.com/\">BigSoundBank</a> and <a href=\"https://freesound.org/\">Freesound</a>. The theme pack does not list a separate source page for each clip.",
      creditsCc0: "CC0 means the recording’s author waived copyright. The clips were shortened and their loudness was evened out.",
      creditsFont: "Font: Fredoka, SIL Open Font License.",
      source: "Source"
    },
    fi: {
      pageTitle: "Taptitaptap",
      creditsTitle: "Äänien tekijät – Taptitaptap",
      themes: "Maailmat",
      playArea: "Leikkialue",
      drawingBoard: "Piirustusalusta",
      drawingColors: "Piirustusvärit",
      moon: "Kuu",
      soundOn: "Ääni päällä",
      soundOff: "Ääni pois",
      soundHint: "Kolmoisnapauta kytkeäksesi äänet",
      reset: "Alusta",
      resetHint: "Kolmoisnapauta aloittaaksesi alusta",
      fullscreen: "Koko näyttö",
      fullscreenHint: "Kolmoisnapauta koko näyttöön",
      parentSettings: "Vanhempien asetukset",
      parentHint: "Kolmoisnapauta avataksesi asetukset",
      language: "Language / Kieli",
      langEn: "English",
      langFi: "Suomi",
      spokenWords: "Puhutut sanat",
      wordsOff: "Pois",
      burpFart: "Röyhtäys- ja pieruäänet",
      gentle: "Lempeä tila",
      gentleHelp: "Ajoneuvot likaantuvat tulen sijaan, paloauto pesee ne, ja syödyt dinosaurukset ponnahtavat takaisin.",
      palette: "Piirustusvärit näkyvissä",
      bubbles: "Saippuakuplat",
      playTimer: "Leikkiajastin",
      timerOff: "Pois",
      timer10: "10 min",
      timer20: "20 min",
      timer30: "30 min",
      pinScreen: "Kiinnitä näyttö",
      unpin: "Vapauta näyttö",
      credits: "Tekijät",
      close: "Sulje",
      showTips: "Näytä vinkit käynnistyksessä",
      sleepTitle: "Nyt on lepohetki",
      sleepHint: "Aikuiset: kolmoisnapauta hammasratasta, niin leikki jatkuu.",
      splashHintBeforeGear: "Aikuisille: kolmoisnapauta",
      splashHintAfterGear: "avataksesi asetukset. Kolmoisnapauta",
      splashHintAfterReset: "aloittaaksesi alusta ja",
      splashHintAfterSound: "äänille.",
      splashLang: "Kieli / Language:",
      splashDontShow: "Älä näytä uudelleen",
      splashLoading: "Ladataan…",
      farm: "Maatila",
      vehicles: "Ajoneuvot",
      construction: "Työmaa",
      exotic: "Eksoottiset eläimet",
      dinosaurs: "Dinosaurukset",
      cute: "Söpöt eläimet",
      motherHen: "Kanaemo",
      drawWhite: "Valkoinen piirustusalusta",
      drawBlack: "Musta piirustusalusta",
      bgMusic: "Taustamusiikki",
      cow: "Lehmä",
      horse: "Hevonen",
      sheep: "Lammas",
      pig: "Sika",
      duck: "Ankka",
      rooster: "Kukko",
      dog: "Koira",
      cat: "Kissa",
      frog: "Sammakko",
      airplane: "Lentokone",
      helicopter: "Helikopteri",
      train: "Juna",
      firetruck: "Paloauto",
      police: "Poliisiauto",
      bus: "Bussi",
      crane: "Nosturi",
      roller: "Jyrä",
      excavator: "Kaivinkone",
      bulldozer: "Puskutraktori",
      dumptruck: "Kippiauto",
      mixer: "Betonimylly",
      parrot: "Papukaija",
      monkey: "Apina",
      elephant: "Elefantti",
      lion: "Leijona",
      zebra: "Seepra",
      hippo: "Virtahepo",
      pterodactyl: "Pterodaktyyli",
      brachiosaurus: "Brachiosaurus",
      stegosaurus: "Stegosaurus",
      trex: "T-Rex",
      triceratops: "Triceratops",
      babydino: "Dinosaurusvauva",
      bunny: "Pupu",
      puppy: "Koiranpentu",
      kitten: "Kissanpentu",
      panda: "Panda",
      fox: "Kettu",
      koala: "Koala",
      sun: "Aurinko",
      cloud: "Pilvi",
      tree: "Puu",
      bush: "Pensas",
      light: "Liikennevalo",
      volcano: "Tulivuori",
      palm: "Palmu",
      barn: "Navetta",
      garage: "Autotalli",
      leaf: "Lehti",
      egg: "Dinosauruksen muna",
      cloudpeek: "Pilvi",
      bubble: "Saippuakupla",
      colorBlack: "Musta",
      colorWhite: "Valkoinen",
      colorRed: "Punainen",
      colorOrange: "Oranssi",
      colorYellow: "Keltainen",
      colorGreen: "Vihreä",
      colorBlue: "Sininen",
      colorPurple: "Violetti",
      colorPink: "Pinkki",
      colorCyan: "Syaani",
      colorRainbow: "Sateenkaari",
      creditsBack: "Takaisin Taptitaptapiin",
      creditsHeading: "Äänien tekijät",
      creditsIntro: "Peli soittaa vain erillisiä äänitiedostoja. Ääni poistettiin animaatiovideoista, eikä peli toista niitä videoita.",
      creditsGenerated: "Törmäys-, vesi-, rouskutus-, suukko-, pudotus-, sade-, kupla- ja piirustusäänet tehdään selaimessa. Ne eivät käytä ylimääräisiä äänitiedostoja.",
      creditsHen: "Kanaemon kuvitus on alkuperäistä ja piirretään selaimessa. Sen plopsahdus, piipitys, kotkotus ja chiptune-taustamusiikki tehdään Web Audio API:lla. Ne eivät käytä ylimääräisiä äänitiedostoja.",
      creditsSpoken: "Puhutut esineiden nimet tehtiin offline-tilassa Piperillä. Englanti käyttää ääntä <code>en_US-ljspeech-medium</code> julkisesta LJ Speech -aineistosta. Suomi käyttää ääntä <code>fi_FI-harri-medium</code>, jonka mallikortti mainitsee CC0-lisensoidun suomenkielisen aineiston. Piper on MIT-lisensoitu.",
      creditsFarm: "Maatila",
      creditsVehicles: "Ajoneuvot",
      creditsConstruction: "Työmaa",
      creditsExotic: "Eksoottiset eläimet",
      creditsDinosaurs: "Dinosaurukset",
      creditsCute: "Söpöt eläimet",
      creditsCuteBody: "Pupu, koiranpentu, kissanpentu, panda, kettu ja koala ovat CC0 1.0 -lisensoituja julkisia äänitteitä palveluista <a href=\"https://bigsoundbank.com/\">BigSoundBank</a> ja <a href=\"https://freesound.org/\">Freesound</a>. Teemapaketissa ei ole erillistä lähdesivua jokaiselle äänitteelle.",
      creditsCc0: "CC0 tarkoittaa, että äänitteen tekijä luopui tekijänoikeudesta. Leikkeet lyhennettiin ja niiden äänenvoimakkuus tasattiin.",
      creditsFont: "Fontti: Fredoka, SIL Open Font License.",
      source: "Lähde"
    }
  };

  function browserDefault() {
    var lang = "";
    try { lang = String(navigator.language || navigator.userLanguage || ""); } catch (err) {}
    return lang.toLowerCase().indexOf("fi") === 0 ? "fi" : "en";
  }

  function readSavedLang() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed.lang === "fi" || parsed.lang === "en") return parsed.lang;
    } catch (err) {}
    return null;
  }

  var current = readSavedLang() || browserDefault();

  function dict() {
    return STRINGS[current] || STRINGS.en;
  }

  function t(key) {
    var table = dict();
    if (table[key] != null) return table[key];
    if (STRINGS.en[key] != null) return STRINGS.en[key];
    return key;
  }

  function apply(root) {
    var scope = root || document;
    document.documentElement.lang = current;
    var titleKey = document.body && document.body.getAttribute("data-i18n-title-page");
    if (titleKey) document.title = t(titleKey);
    else if (document.body && document.body.classList.contains("credits-page")) document.title = t("creditsTitle");
    else document.title = t("pageTitle");

    var nodes = scope.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(nodes[i].getAttribute("data-i18n"));
    }
    var htmlNodes = scope.querySelectorAll("[data-i18n-html]");
    for (var h = 0; h < htmlNodes.length; h++) {
      htmlNodes[h].innerHTML = t(htmlNodes[h].getAttribute("data-i18n-html"));
    }
    var aria = scope.querySelectorAll("[data-i18n-aria]");
    for (var a = 0; a < aria.length; a++) {
      aria[a].setAttribute("aria-label", t(aria[a].getAttribute("data-i18n-aria")));
    }
    var titles = scope.querySelectorAll("[data-i18n-title]");
    for (var n = 0; n < titles.length; n++) {
      titles[n].setAttribute("title", t(titles[n].getAttribute("data-i18n-title")));
    }
  }

  function notifyAndroid() {
    try {
      if (window.TaptitaptapAndroid && window.TaptitaptapAndroid.setLanguage) {
        window.TaptitaptapAndroid.setLanguage(current);
      }
    } catch (err) {}
  }

  function setLang(lang) {
    var next = lang === "fi" ? "fi" : "en";
    if (next === current) {
      apply();
      notifyAndroid();
      return current;
    }
    current = next;
    apply();
    notifyAndroid();
    listeners.forEach(function (fn) {
      try { fn(current); } catch (err) {}
    });
    return current;
  }

  function themeKey(id) {
    if (id === "draw-white") return "drawWhite";
    if (id === "draw-black") return "drawBlack";
    if (id === "mother-hen") return "motherHen";
    return id;
  }

  function colorKey(id) {
    if (id === "ink") return "colorBlack";
    if (id === "chalk") return "colorWhite";
    if (id === "rainbow") return "colorRainbow";
    return "color" + id.charAt(0).toUpperCase() + id.slice(1);
  }

  window.TaptitaptapI18n = {
    lang: function () { return current; },
    t: t,
    apply: apply,
    setLang: setLang,
    themeTitle: function (id) { return t(themeKey(id)); },
    objectName: function (id) { return t(id); },
    colorLabel: function (id) { return t(colorKey(id)); },
    onChange: function (fn) { listeners.push(fn); },
    browserDefault: browserDefault,
    notifyAndroid: notifyAndroid
  };

  document.documentElement.lang = current;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      apply();
      notifyAndroid();
    });
  } else {
    apply();
    notifyAndroid();
  }
})();
