(function () {
  "use strict";

  var world = null;
  var bubblesEl = null;
  var nightLayer = null;
  var moonBtn = null;
  var starsEl = null;
  var host = null;
  var currentTheme = "farm";
  var night = false;
  var peekTimers = [];
  var bubbleTimer = 0;
  var bubbles = [];
  var peekState = {};

  var SUN_SVG = '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="16" fill="#ffd34a"/><g stroke="#ffb703" stroke-width="5" stroke-linecap="round"><path d="M40 8v10M40 62v10M8 40h10M62 40h10M16 16l7 7M57 57l7 7M16 64l7-7M57 23l7-7"/></g></svg>';
  var CLOUD_SVG = '<svg viewBox="0 0 120 70" aria-hidden="true"><ellipse cx="40" cy="42" rx="28" ry="18" fill="#fff"/><ellipse cx="70" cy="38" rx="32" ry="22" fill="#f7fbff"/><ellipse cx="92" cy="46" rx="22" ry="14" fill="#fff"/></svg>';
  var TREE_SVG = '<svg viewBox="0 0 90 110" aria-hidden="true"><rect x="40" y="62" width="12" height="40" rx="4" fill="#8a5a2b"/><circle cx="45" cy="48" r="28" fill="#3fa34a"/><circle cx="28" cy="58" r="16" fill="#4caf50"/><circle cx="62" cy="58" r="16" fill="#2e8b3a"/></svg>';
  var BUSH_SVG = '<svg viewBox="0 0 110 70" aria-hidden="true"><ellipse cx="34" cy="42" rx="26" ry="20" fill="#3d9a45"/><ellipse cx="62" cy="38" rx="30" ry="24" fill="#4caf50"/><ellipse cx="86" cy="46" rx="20" ry="16" fill="#2f8a3a"/></svg>';
  var VOLCANO_SVG = '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M10 82 L48 18 H72 L110 82 Z" fill="#8d6a4f"/><path d="M48 18 H72 L66 34 H54 Z" fill="#5c4030"/><ellipse cx="60" cy="18" rx="14" ry="6" fill="#d96b3a"/></svg>';
  var LIGHT_SVG = '<svg viewBox="0 0 40 90" aria-hidden="true"><rect x="16" y="62" width="8" height="26" fill="#555"/><rect x="6" y="4" width="28" height="60" rx="8" fill="#2b2b2b"/><circle class="tl-red" cx="20" cy="18" r="8" fill="#ff4d4d"/><circle class="tl-yellow" cx="20" cy="34" r="8" fill="#665522"/><circle class="tl-green" cx="20" cy="50" r="8" fill="#224422"/></svg>';
  var BARN_SVG = '<svg viewBox="0 0 140 110" aria-hidden="true"><path d="M10 48 L70 8 L130 48 V104 H10 Z" fill="#c44536"/><rect class="barn-door barn-door-l" x="28" y="52" width="40" height="52" fill="#8b2e24"/><rect class="barn-door barn-door-r" x="72" y="52" width="40" height="52" fill="#8b2e24"/><path d="M28 52 L68 78 L28 104" fill="none" stroke="#f2d2a2" stroke-width="3"/><path d="M112 52 L72 78 L112 104" fill="none" stroke="#f2d2a2" stroke-width="3"/></svg>';
  var GARAGE_SVG = '<svg viewBox="0 0 140 100" aria-hidden="true"><rect x="8" y="18" width="124" height="76" rx="8" fill="#d9c7a2"/><rect class="garage-door" x="22" y="32" width="96" height="62" fill="#7a8ea3"/><path d="M22 44h96M22 56h96M22 68h96M22 80h96" stroke="#5d7084" stroke-width="3"/></svg>';
  var LEAF_SVG = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 8 C100 28 112 70 60 112 C8 70 20 28 60 8Z" fill="#3fa34a"/><path d="M60 18 V104" stroke="#2d7a38" stroke-width="4"/></svg>';
  var EGG_SVG = '<svg viewBox="0 0 100 120" aria-hidden="true"><ellipse cx="50" cy="68" rx="36" ry="46" fill="#f3e2b8"/><ellipse cx="50" cy="68" rx="36" ry="46" fill="none" stroke="#d7be86" stroke-width="4"/><path class="egg-crack" d="M28 62 l10 8 8-12 10 10 12-8" fill="none" stroke="#c4a46a" stroke-width="3"/></svg>';
  var PALM_SVG = '<svg viewBox="0 0 90 120" aria-hidden="true"><rect x="42" y="58" width="8" height="54" rx="3" fill="#8a5a2b"/><path d="M46 58 C20 40 8 48 6 62 C28 50 40 58 46 58Z" fill="#3fa34a"/><path d="M46 58 C72 38 86 50 84 64 C64 50 52 58 46 58Z" fill="#4caf50"/><path d="M46 56 C40 28 58 18 70 22 C56 34 50 48 46 56Z" fill="#2e8b3a"/></svg>';

  var THEMES = {
    farm: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [78, 12], port: [86, 20] },
        { id: "cloud", kind: "cloud", html: CLOUD_SVG, land: [22, 12], port: [24, 11] },
        { id: "tree", kind: "tree", html: TREE_SVG, land: [90, 38], port: [86, 28], drop: "fruit" }
      ],
      peeks: [
        { id: "barn", kind: "barn", html: BARN_SVG, hide: "sheep", land: [12, 30], port: [16, 24] },
        { id: "bush", kind: "bush", html: BUSH_SVG, hide: "frog", land: [88, 78], port: [82, 78] }
      ]
    },
    vehicles: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [50, 11], port: [86, 20] },
        { id: "cloud", kind: "cloud", html: CLOUD_SVG, land: [20, 12], port: [22, 20] },
        { id: "tree", kind: "tree", html: TREE_SVG, land: [8, 36], port: [88, 32], drop: "leaves" },
        { id: "light", kind: "light", html: LIGHT_SVG, land: [92, 58], port: [86, 62] }
      ],
      peeks: [
        { id: "garage", kind: "garage", html: GARAGE_SVG, hide: "police", land: [14, 42], port: [22, 40] },
        { id: "cloudpeek", kind: "cloud", html: CLOUD_SVG, hide: "helicopter", land: [70, 14], port: [74, 14] }
      ]
    },
    construction: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [50, 11], port: [86, 20] },
        { id: "cloud", kind: "cloud", html: CLOUD_SVG, land: [22, 12], port: [22, 20] },
        { id: "tree", kind: "tree", html: TREE_SVG, land: [8, 34], port: [12, 32], drop: "leaves" },
        { id: "light", kind: "light", html: LIGHT_SVG, land: [90, 62], port: [84, 70] }
      ],
      peeks: [
        { id: "garage", kind: "garage", html: GARAGE_SVG, hide: "dumptruck", land: [78, 48], port: [70, 46] },
        { id: "bush", kind: "bush", html: BUSH_SVG, hide: "roller", land: [16, 78], port: [20, 80] }
      ]
    },
    exotic: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [50, 11], port: [86, 20] },
        { id: "cloud", kind: "cloud", html: CLOUD_SVG, land: [28, 12], port: [22, 20] },
        { id: "tree", kind: "tree", html: TREE_SVG, land: [86, 36], port: [18, 36], drop: "fruit" }
      ],
      peeks: [
        { id: "leaf", kind: "leaf", html: LEAF_SVG, hide: "parrot", land: [12, 72], port: [16, 78] },
        { id: "bush", kind: "bush", html: BUSH_SVG, hide: "monkey", land: [88, 74], port: [82, 76] }
      ]
    },
    dinosaurs: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [18, 12], port: [86, 20] },
        { id: "cloud", kind: "cloud", html: CLOUD_SVG, land: [78, 12], port: [22, 20] },
        { id: "palm", kind: "tree", html: PALM_SVG, land: [8, 34], port: [12, 30], drop: "leaves" },
        { id: "volcano", kind: "volcano", html: VOLCANO_SVG, land: [50, 28], port: [50, 32] }
      ],
      peeks: [
        { id: "egg", kind: "egg", html: EGG_SVG, hide: "babydino", land: [86, 70], port: [80, 74] },
        { id: "bush", kind: "bush", html: BUSH_SVG, hide: "stegosaurus", land: [14, 74], port: [18, 78] }
      ]
    },
    cute: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [50, 11], port: [86, 20] },
        { id: "cloud", kind: "cloud", html: CLOUD_SVG, land: [22, 12], port: [22, 20] },
        { id: "bush", kind: "bush", html: BUSH_SVG, land: [88, 40], port: [84, 32], drop: "fruit" }
      ],
      peeks: [
        { id: "bush", kind: "bush", html: BUSH_SVG, hide: "bunny", land: [12, 70], port: [16, 74] },
        { id: "cloudpeek", kind: "cloud", html: CLOUD_SVG, hide: "koala", land: [74, 14], port: [76, 16] }
      ]
    }
  };

  function uiText(key, fallback) {
    if (window.TaptitaptapI18n && window.TaptitaptapI18n.t) return window.TaptitaptapI18n.t(key);
    return fallback || key;
  }

  function portrait() {
    return window.innerHeight >= window.innerWidth;
  }

  function place(el, spec) {
    var pos = portrait() ? spec.port : spec.land;
    el.style.left = pos[0] + "%";
    el.style.top = pos[1] + "%";
  }

  function soundOn() {
    return host && host.soundOn ? host.soundOn() : true;
  }

  function tone(freq, duration, type, gainValue, slideTo) {
    if (!soundOn() || (host && host.isSleeping && host.isSleeping())) return;
    var ctx = host && host.getAudioCtx ? host.getAudioCtx() : null;
    if (!ctx) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainValue || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function noiseBurst(duration, gainValue, filterFreq) {
    if (!soundOn() || (host && host.isSleeping && host.isSleeping())) return;
    var ctx = host && host.getAudioCtx ? host.getAudioCtx() : null;
    if (!ctx) return;
    var length = Math.floor(ctx.sampleRate * duration);
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq || 1200;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  function clearPeekTimers() {
    peekTimers.forEach(function (timer) { clearTimeout(timer); });
    peekTimers = [];
  }

  function later(fn, ms) {
    var timer = setTimeout(fn, ms);
    peekTimers.push(timer);
    return timer;
  }

  function rainAt(el) {
    noiseBurst(0.9, 0.07, 1800);
    tone(520, 0.2, "sine", 0.03, 280);
    var rect = el.getBoundingClientRect();
    for (var i = 0; i < 10; i++) {
      (function (index) {
        var drop = document.createElement("span");
        drop.className = "raindrop";
        drop.style.left = (rect.left + 18 + (index % 5) * 16) + "px";
        drop.style.top = (rect.bottom - 8) + "px";
        drop.style.animationDelay = (index * 0.05) + "s";
        document.getElementById("fx").appendChild(drop);
        setTimeout(function () { if (drop.parentNode) drop.parentNode.removeChild(drop); }, 1100);
      })(i);
    }
  }

  function dropBits(el, kind) {
    tone(kind === "fruit" ? 420 : 360, 0.16, "triangle", 0.05, 180);
    var rect = el.getBoundingClientRect();
    for (var i = 0; i < 6; i++) {
      (function (index) {
        var bit = document.createElement("span");
        bit.className = kind === "fruit" ? "fall-fruit" : "fall-leaf";
        bit.style.left = (rect.left + rect.width * 0.3 + index * 8) + "px";
        bit.style.top = (rect.top + rect.height * 0.45) + "px";
        bit.style.animationDelay = (index * 0.06) + "s";
        document.getElementById("fx").appendChild(bit);
        setTimeout(function () { if (bit.parentNode) bit.parentNode.removeChild(bit); }, 1200);
      })(i);
    }
  }

  function puffVolcano(el) {
    noiseBurst(0.7, 0.06, 500);
    tone(140, 0.3, "sine", 0.04, 80);
    var rect = el.getBoundingClientRect();
    for (var i = 0; i < 6; i++) {
      (function (index) {
        var puff = document.createElement("span");
        puff.className = "volcano-puff";
        puff.style.left = (rect.left + rect.width / 2 + (index - 3) * 8) + "px";
        puff.style.top = (rect.top + 8) + "px";
        puff.style.animationDelay = (index * 0.07) + "s";
        document.getElementById("fx").appendChild(puff);
        setTimeout(function () { if (puff.parentNode) puff.parentNode.removeChild(puff); }, 1400);
      })(i);
    }
  }

  function cycleLight(el) {
    var order = ["red", "yellow", "green"];
    var current = el.getAttribute("data-light") || "red";
    var next = order[(order.indexOf(current) + 1) % 3];
    el.setAttribute("data-light", next);
    tone(next === "green" ? 660 : next === "yellow" ? 520 : 380, 0.12, "sine", 0.05);
  }

  function setNight(on) {
    night = !!on;
    document.getElementById("scene").classList.toggle("is-night", night);
    if (nightLayer) nightLayer.hidden = !night;
    var sun = world && world.querySelector(".hotspot-sun");
    if (sun) sun.hidden = night;
  }

  function makeStars() {
    if (!starsEl) return;
    starsEl.innerHTML = "";
    for (var i = 0; i < 18; i++) {
      var star = document.createElement("span");
      star.className = "twinkle";
      star.style.left = (6 + (i * 17) % 88) + "%";
      star.style.top = (6 + (i * 11) % 36) + "%";
      star.style.animationDelay = ((i % 7) * 0.2) + "s";
      starsEl.appendChild(star);
    }
  }

  function revealPeek(cover, spec) {
    if (cover.classList.contains("is-open")) return;
    cover.classList.add("is-open");
    var animal = world.querySelector('.peek-animal[data-peek="' + spec.id + '"]');
    if (animal) {
      animal.hidden = false;
      animal.classList.add("is-peek-pop");
    }
    tone(640, 0.12, "sine", 0.07, 980);
    if (host && host.playObject) host.playObject(spec.hide);
    later(function () { closePeek(cover, spec); }, 8000);
  }

  function closePeek(cover, spec) {
    cover.classList.remove("is-open");
    var animal = world.querySelector('.peek-animal[data-peek="' + spec.id + '"]');
    if (animal) {
      animal.hidden = true;
      animal.classList.remove("is-peek-pop");
    }
  }

  function bindCover(cover, spec) {
    var startX = 0;
    var startY = 0;
    var dragging = false;
    cover.addEventListener("pointerdown", function (event) {
      if (event.button != null && event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      if (host && host.unlockAudio) host.unlockAudio();
      startX = event.clientX;
      startY = event.clientY;
      dragging = false;
      try { cover.setPointerCapture(event.pointerId); } catch (err) {}
    });
    cover.addEventListener("pointermove", function (event) {
      var dx = event.clientX - startX;
      var dy = event.clientY - startY;
      if ((dx * dx + dy * dy) > 18 * 18) dragging = true;
      if (dragging) {
        cover.style.setProperty("--peek-dx", Math.max(-40, Math.min(40, dx)) + "px");
      }
    });
    cover.addEventListener("pointerup", function (event) {
      event.stopPropagation();
      cover.style.setProperty("--peek-dx", "0px");
      revealPeek(cover, spec);
    });
  }

  function bindHotspot(el, spec) {
    el.addEventListener("pointerdown", function (event) {
      event.preventDefault();
      event.stopPropagation();
    });
    el.addEventListener("pointerup", function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (host && host.unlockAudio) host.unlockAudio();
      if (host && host.isSleeping && host.isSleeping()) return;
      el.classList.remove("is-hot");
      void el.offsetWidth;
      el.classList.add("is-hot");
      if (spec.kind === "cloud") rainAt(el);
      else if (spec.kind === "tree") dropBits(el, spec.drop || "leaves");
      else if (spec.kind === "sun") setNight(true);
      else if (spec.kind === "volcano") puffVolcano(el);
      else if (spec.kind === "light") cycleLight(el);
    });
  }

  function renderTheme(themeId) {
    currentTheme = themeId;
    clearPeekTimers();
    if (!world) return;
    world.innerHTML = "";
    peekState = {};
    var conf = THEMES[themeId];
    var drawing = themeId === "draw-white" || themeId === "draw-black" || themeId === "mother-hen";
    world.hidden = drawing;
    if (!conf || drawing) return;

    conf.hotspots.forEach(function (spec) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hotspot hotspot-" + spec.kind;
      btn.setAttribute("data-hotspot", spec.id);
      btn.setAttribute("aria-label", uiText(spec.id, spec.id));
      btn.setAttribute("title", uiText(spec.id, spec.id));
      btn.innerHTML = spec.html;
      if (spec.kind === "light") btn.setAttribute("data-light", "red");
      place(btn, spec);
      bindHotspot(btn, spec);
      world.appendChild(btn);
    });

    conf.peeks.forEach(function (spec) {
      var cover = document.createElement("button");
      cover.type = "button";
      cover.className = "peek-cover peek-" + spec.kind;
      cover.setAttribute("data-peek", spec.id);
      cover.setAttribute("aria-label", uiText(spec.id, spec.id));
      cover.setAttribute("title", uiText(spec.id, spec.id));
      cover.innerHTML = spec.html;
      place(cover, spec);
      bindCover(cover, spec);
      world.appendChild(cover);

      var animal = document.createElement("button");
      animal.type = "button";
      animal.className = "peek-animal";
      animal.setAttribute("data-peek", spec.id);
      animal.setAttribute("data-id", spec.hide);
      animal.setAttribute("aria-label", uiText(spec.hide, spec.hide));
      animal.hidden = true;
      animal.innerHTML = '<img src="assets/img/' + spec.hide + '.png" alt="">';
      place(animal, spec);
      animal.addEventListener("pointerup", function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (host && host.playObject) host.playObject(spec.hide);
      });
      world.appendChild(animal);
    });

    setNight(night);
    layout();
  }

  function layout() {
    if (!world) return;
    var conf = THEMES[currentTheme];
    if (!conf) return;
    conf.hotspots.forEach(function (spec) {
      var el = world.querySelector('[data-hotspot="' + spec.id + '"]');
      if (el) place(el, spec);
    });
    conf.peeks.forEach(function (spec) {
      var cover = world.querySelector('.peek-cover[data-peek="' + spec.id + '"]');
      var animal = world.querySelector('.peek-animal[data-peek="' + spec.id + '"]');
      if (cover) place(cover, spec);
      if (animal) place(animal, spec);
    });
  }

  function bubblesEnabled() {
    if (host && host.bubblesOn) return host.bubblesOn();
    return true;
  }

  function popBubble(node) {
    if (!node || node.classList.contains("is-pop")) return;
    node.classList.add("is-pop");
    tone(980, 0.12, "sine", 0.06, 420);
    tone(1320, 0.1, "triangle", 0.03);
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
      bubbles = bubbles.filter(function (item) { return item !== node; });
    }, 280);
  }

  function spawnBubble() {
    if (!bubblesEl || !bubblesEnabled()) return;
    if (host && host.isDragging && host.isDragging()) return;
    if (host && host.isSleeping && host.isSleeping()) return;
    if (currentTheme === "draw-white" || currentTheme === "draw-black" || currentTheme === "mother-hen") return;
    bubbles = bubbles.filter(function (node) { return node.parentNode; });
    if (bubbles.length >= 5) return;
    var node = document.createElement("button");
    node.type = "button";
    node.className = "soap-bubble";
    node.setAttribute("aria-label", uiText("bubble", "Soap bubble"));
    var size = 34 + Math.random() * 28;
    node.style.width = size + "px";
    node.style.height = size + "px";
    node.style.left = (8 + Math.random() * 80) + "%";
    node.style.bottom = "-40px";
    node.style.animationDuration = (7 + Math.random() * 4) + "s";
    node.addEventListener("pointerup", function (event) {
      event.preventDefault();
      event.stopPropagation();
      popBubble(node);
    });
    bubblesEl.appendChild(node);
    bubbles.push(node);
    setTimeout(function () {
      if (node.parentNode && !node.classList.contains("is-pop")) {
        node.parentNode.removeChild(node);
        bubbles = bubbles.filter(function (item) { return item !== node; });
      }
    }, 12000);
  }

  function spawnBurst(count) {
    for (var i = 0; i < (count || 3); i++) spawnBubble();
  }

  function scheduleBubbles() {
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () {
      spawnBubble();
      scheduleBubbles();
    }, 2800 + Math.random() * 2200);
  }

  function clearBubbles() {
    bubbles.forEach(function (node) {
      if (node.parentNode) node.parentNode.removeChild(node);
    });
    bubbles = [];
  }

  function reset() {
    clearPeekTimers();
    renderTheme(currentTheme);
    clearBubbles();
  }

  function init(options) {
    host = options || {};
    world = document.getElementById("world");
    bubblesEl = document.getElementById("bubbles");
    nightLayer = document.getElementById("nightLayer");
    moonBtn = document.getElementById("moonBtn");
    starsEl = document.getElementById("stars");
    makeStars();
    if (moonBtn) {
      moonBtn.addEventListener("pointerup", function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (host && host.unlockAudio) host.unlockAudio();
        if (host && host.isSleeping && host.isSleeping()) return;
        setNight(false);
        tone(480, 0.18, "sine", 0.05, 720);
      });
    }
    window.addEventListener("resize", layout);
    scheduleBubbles();
  }

  window.TaptitaptapWorld = {
    init: init,
    show: renderTheme,
    reset: reset,
    layout: layout,
    setNight: setNight,
    isNight: function () { return night; },
    spawnBubbles: spawnBurst,
    popBubble: popBubble,
    applyLabels: function () {
      if (!world) return;
      var conf = THEMES[currentTheme];
      if (!conf) return;
      conf.hotspots.forEach(function (spec) {
        var el = world.querySelector('[data-hotspot="' + spec.id + '"]');
        if (!el) return;
        el.setAttribute("aria-label", uiText(spec.id, spec.id));
        el.setAttribute("title", uiText(spec.id, spec.id));
      });
      conf.peeks.forEach(function (spec) {
        var cover = world.querySelector('.peek-cover[data-peek="' + spec.id + '"]');
        var animal = world.querySelector('.peek-animal[data-peek="' + spec.id + '"]');
        if (cover) {
          cover.setAttribute("aria-label", uiText(spec.id, spec.id));
          cover.setAttribute("title", uiText(spec.id, spec.id));
        }
        if (animal) animal.setAttribute("aria-label", uiText(spec.hide, spec.hide));
      });
      if (bubblesEl) {
        var nodes = bubblesEl.querySelectorAll(".soap-bubble");
        for (var i = 0; i < nodes.length; i++) {
          nodes[i].setAttribute("aria-label", uiText("bubble", "Soap bubble"));
        }
      }
      if (moonBtn) moonBtn.setAttribute("aria-label", uiText("moon", "Moon"));
    },
    openPeek: function (id) {
      var conf = THEMES[currentTheme];
      if (!conf) return false;
      for (var i = 0; i < conf.peeks.length; i++) {
        if (conf.peeks[i].id === id) {
          var cover = world.querySelector('.peek-cover[data-peek="' + id + '"]');
          if (cover) revealPeek(cover, conf.peeks[i]);
          return true;
        }
      }
      return false;
    },
    peekOpen: function () {
      return !!(world && world.querySelector(".peek-cover.is-open"));
    }
  };
})();
