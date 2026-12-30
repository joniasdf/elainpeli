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
  var debugHotspots = false;

  function svgWrap(inner) {
    return '<svg viewBox="0 0 120 120" aria-hidden="true">' + inner + "</svg>";
  }

  var SUN_SVG = svgWrap(
    '<defs>' +
      '<radialGradient id="sunGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff4b0" stop-opacity="0.95"/><stop offset="42%" stop-color="#ffd24a" stop-opacity="0.55"/><stop offset="100%" stop-color="#ffb703" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="sunCore" cx="38%" cy="32%" r="70%"><stop offset="0%" stop-color="#fff8d2"/><stop offset="45%" stop-color="#ffd34a"/><stop offset="100%" stop-color="#f0a020"/></radialGradient>' +
    "</defs>" +
    '<circle class="sun-glow" cx="60" cy="60" r="54" fill="url(#sunGlow)"/>' +
    '<g class="sun-rays" fill="#ffcc4a" opacity="0.92">' +
      '<path d="M60 8 L66 34 L54 34 Z"/><path d="M60 112 L66 86 L54 86 Z"/>' +
      '<path d="M8 60 L34 54 L34 66 Z"/><path d="M112 60 L86 54 L86 66 Z"/>' +
      '<path d="M22 22 L42 40 L34 46 Z"/><path d="M98 98 L78 80 L86 74 Z"/>' +
      '<path d="M22 98 L42 80 L34 74 Z"/><path d="M98 22 L78 40 L86 46 Z"/>' +
    "</g>" +
    '<circle cx="60" cy="60" r="24" fill="url(#sunCore)" stroke="#f0b429" stroke-width="2"/>' +
    '<ellipse cx="52" cy="52" rx="8" ry="5" fill="#fff8dc" opacity="0.7"/>'
  );

  var BUSH_SVG = svgWrap(
    '<defs>' +
      '<radialGradient id="bushLeafA" cx="40%" cy="30%" r="70%"><stop offset="0%" stop-color="#8ed86a"/><stop offset="55%" stop-color="#3f9a45"/><stop offset="100%" stop-color="#246b32"/></radialGradient>' +
      '<radialGradient id="bushLeafB" cx="35%" cy="28%" r="70%"><stop offset="0%" stop-color="#b6ea7a"/><stop offset="50%" stop-color="#4caf50"/><stop offset="100%" stop-color="#2d7a38"/></radialGradient>' +
      '<linearGradient id="bushShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1d4a24" stop-opacity="0"/><stop offset="100%" stop-color="#1d4a24" stop-opacity="0.35"/></linearGradient>' +
    "</defs>" +
    '<ellipse cx="60" cy="104" rx="40" ry="8" fill="rgba(40,60,24,0.28)"/>' +
    '<ellipse cx="38" cy="70" rx="28" ry="24" fill="url(#bushLeafA)" stroke="#1f5a2a" stroke-width="2"/>' +
    '<ellipse cx="78" cy="68" rx="30" ry="26" fill="url(#bushLeafB)" stroke="#1f5a2a" stroke-width="2"/>' +
    '<ellipse cx="58" cy="52" rx="32" ry="26" fill="url(#bushLeafB)" stroke="#1f5a2a" stroke-width="2"/>' +
    '<ellipse cx="46" cy="78" rx="22" ry="16" fill="url(#bushLeafA)"/>' +
    '<ellipse cx="74" cy="80" rx="20" ry="15" fill="#2f8a3a"/>' +
    '<ellipse cx="52" cy="46" rx="10" ry="6" fill="#d8f5a8" opacity="0.55"/>' +
    '<ellipse cx="70" cy="58" rx="8" ry="5" fill="#d8f5a8" opacity="0.4"/>' +
    '<ellipse cx="60" cy="86" rx="36" ry="16" fill="url(#bushShade)"/>'
  );

  var LIGHT_SVG =
    '<svg viewBox="0 0 48 110" aria-hidden="true">' +
      "<defs>" +
        '<linearGradient id="tlPole" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#6d7380"/><stop offset="50%" stop-color="#c5cad3"/><stop offset="100%" stop-color="#4e5560"/></linearGradient>' +
        '<linearGradient id="tlBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3a3f4a"/><stop offset="100%" stop-color="#1b1e26"/></linearGradient>' +
      "</defs>" +
      '<ellipse cx="24" cy="104" rx="12" ry="4" fill="rgba(30,34,28,0.28)"/>' +
      '<rect x="21" y="70" width="6" height="34" rx="2" fill="url(#tlPole)"/>' +
      '<rect x="8" y="6" width="32" height="68" rx="10" fill="url(#tlBody)" stroke="#0e1016" stroke-width="2"/>' +
      '<rect x="12" y="10" width="24" height="60" rx="8" fill="#252a34"/>' +
      '<circle class="tl-red" cx="24" cy="24" r="8" fill="#ff4d4d"/>' +
      '<circle class="tl-yellow" cx="24" cy="40" r="8" fill="#665522"/>' +
      '<circle class="tl-green" cx="24" cy="56" r="8" fill="#224422"/>' +
      '<circle cx="21" cy="21" r="2.2" fill="#fff" opacity="0.45"/>' +
    "</svg>";

  var BARN_SVG =
    '<svg viewBox="0 0 140 120" aria-hidden="true">' +
      "<defs>" +
        '<linearGradient id="barnWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e25a48"/><stop offset="100%" stop-color="#a33228"/></linearGradient>' +
        '<linearGradient id="barnRoof" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8a4a32"/><stop offset="100%" stop-color="#5c2e20"/></linearGradient>' +
        '<linearGradient id="barnDoor" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#c9844a"/><stop offset="50%" stop-color="#e0a45c"/><stop offset="100%" stop-color="#b56e38"/></linearGradient>' +
      "</defs>" +
      '<ellipse cx="70" cy="112" rx="52" ry="6" fill="rgba(40,30,18,0.28)"/>' +
      '<path d="M12 50 L70 10 L128 50 V108 H12 Z" fill="url(#barnWall)" stroke="#6e241c" stroke-width="3"/>' +
      '<path d="M8 52 L70 8 L132 52 L124 58 L70 18 L16 58 Z" fill="url(#barnRoof)" stroke="#4a2418" stroke-width="2"/>' +
      '<rect x="62" y="22" width="16" height="12" rx="2" fill="#f4e2b0" stroke="#8a5a2b" stroke-width="1.5"/>' +
      '<g class="barn-door barn-door-l">' +
        '<rect x="28" y="56" width="40" height="52" fill="url(#barnDoor)" stroke="#7a4a22" stroke-width="2"/>' +
        '<path d="M34 60v44M42 60v44M50 60v44M58 60v44" stroke="#a86a32" stroke-width="1.4"/>' +
        '<path d="M28 56 L68 82 L28 108" fill="none" stroke="#f2d2a2" stroke-width="3"/>' +
        '<circle cx="60" cy="82" r="2.4" fill="#5a3418"/>' +
      "</g>" +
      '<g class="barn-door barn-door-r">' +
        '<rect x="72" y="56" width="40" height="52" fill="url(#barnDoor)" stroke="#7a4a22" stroke-width="2"/>' +
        '<path d="M80 60v44M88 60v44M96 60v44M104 60v44" stroke="#a86a32" stroke-width="1.4"/>' +
        '<path d="M112 56 L72 82 L112 108" fill="none" stroke="#f2d2a2" stroke-width="3"/>' +
        '<circle cx="80" cy="82" r="2.4" fill="#5a3418"/>' +
      "</g>" +
    "</svg>";

  var GARAGE_SVG =
    '<svg viewBox="0 0 140 110" aria-hidden="true">' +
      "<defs>" +
        '<linearGradient id="garWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f0e2c4"/><stop offset="100%" stop-color="#d2bc94"/></linearGradient>' +
        '<linearGradient id="garDoor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#9aadc0"/><stop offset="100%" stop-color="#6d8296"/></linearGradient>' +
        '<linearGradient id="garRoof" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c45a48"/><stop offset="100%" stop-color="#8a3428"/></linearGradient>' +
      "</defs>" +
      '<ellipse cx="70" cy="104" rx="54" ry="5" fill="rgba(40,30,18,0.26)"/>' +
      '<path d="M10 28 L70 8 L130 28 V36 H10 Z" fill="url(#garRoof)" stroke="#6e241c" stroke-width="2"/>' +
      '<rect x="12" y="34" width="116" height="68" rx="6" fill="url(#garWall)" stroke="#8a7048" stroke-width="2.5"/>' +
      '<g class="garage-door">' +
        '<rect x="26" y="44" width="88" height="56" rx="3" fill="url(#garDoor)" stroke="#4e6070" stroke-width="2"/>' +
        '<path d="M26 54h88M26 64h88M26 74h88M26 84h88M26 94h88" stroke="#5d7084" stroke-width="2.4"/>' +
        '<rect x="64" y="70" width="12" height="6" rx="2" fill="#d9c7a2"/>' +
      "</g>" +
    "</svg>";

  var LEAF_SVG = svgWrap(
    "<defs>" +
      '<linearGradient id="leafFill" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8ed86a"/><stop offset="45%" stop-color="#3f9a45"/><stop offset="100%" stop-color="#246b32"/></linearGradient>' +
    "</defs>" +
    '<ellipse cx="62" cy="108" rx="28" ry="6" fill="rgba(40,60,24,0.26)"/>' +
    '<path d="M60 10 C104 30 114 74 60 112 C6 74 16 30 60 10Z" fill="url(#leafFill)" stroke="#1f5a2a" stroke-width="3"/>' +
    '<path d="M60 20 V104" stroke="#2d7a38" stroke-width="3.5" stroke-linecap="round"/>' +
    '<path d="M60 40 C46 46 36 44 30 40M60 56 C76 62 88 60 94 54M60 74 C44 80 34 78 28 74" fill="none" stroke="#2d7a38" stroke-width="2.4" stroke-linecap="round"/>' +
    '<ellipse cx="48" cy="36" rx="10" ry="6" fill="#d8f5a8" opacity="0.5"/>'
  );

  var EGG_SVG =
    '<svg viewBox="0 0 100 120" aria-hidden="true">' +
      "<defs>" +
        '<radialGradient id="eggShell" cx="36%" cy="30%" r="70%"><stop offset="0%" stop-color="#fff6dc"/><stop offset="42%" stop-color="#f0d7a0"/><stop offset="100%" stop-color="#c9a46a"/></radialGradient>' +
        '<radialGradient id="eggShine" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff" stop-opacity="0.85"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      "</defs>" +
      '<ellipse cx="50" cy="110" rx="28" ry="6" fill="rgba(50,40,20,0.28)"/>' +
      '<ellipse cx="50" cy="66" rx="36" ry="46" fill="url(#eggShell)" stroke="#a7844a" stroke-width="3"/>' +
      '<ellipse cx="38" cy="46" rx="12" ry="16" fill="url(#eggShine)"/>' +
      '<circle cx="42" cy="70" r="3.2" fill="#b8894e" opacity="0.7"/>' +
      '<circle cx="58" cy="58" r="2.4" fill="#a8743c" opacity="0.65"/>' +
      '<circle cx="62" cy="80" r="3.6" fill="#c49658" opacity="0.6"/>' +
      '<circle cx="36" cy="84" r="2.2" fill="#b8894e" opacity="0.55"/>' +
      '<circle cx="50" cy="92" r="2.8" fill="#a8743c" opacity="0.5"/>' +
      '<path class="egg-crack" d="M30 62 l10 8 8-12 10 10 12-8" fill="none" stroke="#8a6230" stroke-width="2.6" stroke-linecap="round"/>' +
    "</svg>";

  var CLOUD_PEEK_SVG =
    '<svg viewBox="0 0 140 80" aria-hidden="true">' +
      "<defs>" +
        '<radialGradient id="cloudPuff" cx="40%" cy="30%" r="70%"><stop offset="0%" stop-color="#ffffff"/><stop offset="70%" stop-color="#eef6ff"/><stop offset="100%" stop-color="#c9ddf2"/></radialGradient>' +
      "</defs>" +
      '<ellipse cx="70" cy="70" rx="46" ry="6" fill="rgba(80,110,140,0.18)"/>' +
      '<ellipse cx="46" cy="46" rx="30" ry="20" fill="url(#cloudPuff)" stroke="#b7cce0" stroke-width="2"/>' +
      '<ellipse cx="78" cy="40" rx="34" ry="24" fill="url(#cloudPuff)" stroke="#b7cce0" stroke-width="2"/>' +
      '<ellipse cx="104" cy="50" rx="24" ry="16" fill="url(#cloudPuff)" stroke="#b7cce0" stroke-width="2"/>' +
      '<ellipse cx="62" cy="34" rx="14" ry="8" fill="#fff" opacity="0.7"/>' +
    "</svg>";

  var THEMES = {
    farm: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [50, 16], port: [48, 18] },
        { id: "cloud", kind: "cloud", painted: true, land: [16, 12], port: [14, 11], landSize: [24, 14], portSize: [28, 12] },
        { id: "tree", kind: "tree", painted: true, land: [90, 42], port: [88, 28], landSize: [18, 28], portSize: [24, 22], drop: "fruit" }
      ],
      peeks: [
        { id: "barn", kind: "barn", html: BARN_SVG, hide: "sheep", land: [20, 58], port: [22, 40] },
        { id: "bush", kind: "bush", html: BUSH_SVG, hide: "frog", land: [82, 82], port: [74, 82] }
      ]
    },
    vehicles: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [50, 16], port: [50, 20] },
        { id: "cloud", kind: "cloud", painted: true, land: [16, 12], port: [16, 14], landSize: [24, 14], portSize: [30, 12] },
        { id: "tree", kind: "tree", painted: true, land: [8, 34], port: [8, 42], landSize: [14, 24], portSize: [18, 22], drop: "leaves" },
        { id: "light", kind: "light", html: LIGHT_SVG, land: [90, 56], port: [88, 56] }
      ],
      peeks: [
        { id: "garage", kind: "garage", html: GARAGE_SVG, hide: "police", land: [16, 48], port: [30, 48] },
        { id: "cloudpeek", kind: "cloud", html: CLOUD_PEEK_SVG, hide: "helicopter", land: [68, 18], port: [76, 38] }
      ]
    },
    construction: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [50, 16], port: [50, 22] },
        { id: "cloud", kind: "cloud", painted: true, land: [16, 12], port: [14, 18], landSize: [24, 14], portSize: [28, 14] },
        { id: "tree", kind: "tree", painted: true, land: [8, 30], port: [8, 42], landSize: [16, 26], portSize: [20, 24], drop: "leaves" },
        { id: "light", kind: "light", html: LIGHT_SVG, land: [88, 56], port: [86, 60] }
      ],
      peeks: [
        { id: "garage", kind: "garage", html: GARAGE_SVG, hide: "dumptruck", land: [82, 62], port: [58, 68] },
        { id: "bush", kind: "bush", html: BUSH_SVG, hide: "roller", land: [18, 78], port: [28, 80] }
      ]
    },
    exotic: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [50, 16], port: [50, 20] },
        { id: "cloud", kind: "cloud", painted: true, land: [22, 10], port: [16, 14], landSize: [22, 12], portSize: [28, 12] },
        { id: "tree", kind: "tree", painted: true, land: [78, 30], port: [14, 38], landSize: [22, 24], portSize: [24, 22], drop: "fruit" }
      ],
      peeks: [
        { id: "leaf", kind: "leaf", html: LEAF_SVG, hide: "parrot", land: [18, 78], port: [24, 80] },
        { id: "bush", kind: "bush", html: BUSH_SVG, hide: "monkey", land: [82, 78], port: [74, 78] }
      ]
    },
    dinosaurs: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [34, 16], port: [36, 20] },
        { id: "cloud", kind: "cloud", painted: true, land: [16, 12], port: [16, 16], landSize: [24, 14], portSize: [28, 12] },
        { id: "palm", kind: "tree", painted: true, land: [8, 32], port: [12, 38], landSize: [14, 22], portSize: [20, 22], drop: "leaves" },
        { id: "volcano", kind: "volcano", painted: true, land: [50, 32], port: [50, 39], landSize: [20, 14], portSize: [22, 13], landCrater: [50, 28], portCrater: [50, 33] }
      ],
      peeks: [
        { id: "egg", kind: "egg", html: EGG_SVG, hide: "babydino", land: [82, 78], port: [74, 78] },
        { id: "bush", kind: "bush", html: BUSH_SVG, hide: "stegosaurus", land: [16, 78], port: [24, 80] }
      ]
    },
    cute: {
      hotspots: [
        { id: "sun", kind: "sun", html: SUN_SVG, land: [50, 16], port: [50, 18] },
        { id: "cloud", kind: "cloud", painted: true, land: [16, 12], port: [14, 12], landSize: [24, 14], portSize: [28, 12] },
        { id: "tree", kind: "tree", painted: true, land: [90, 42], port: [92, 36], landSize: [18, 24], portSize: [20, 20], drop: "fruit" }
      ],
      peeks: [
        { id: "bush", kind: "bush", html: BUSH_SVG, hide: "bunny", land: [18, 78], port: [24, 78] },
        { id: "cloudpeek", kind: "cloud", html: CLOUD_PEEK_SVG, hide: "koala", land: [70, 16], port: [76, 38] }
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

  function activeBg() {
    return document.getElementById(portrait() ? "bgPort" : "bgLand");
  }

  function coverPoint(xPct, yPct) {
    var img = activeBg();
    var vw = window.innerWidth || 1;
    var vh = window.innerHeight || 1;
    var iw = (img && img.naturalWidth) || (portrait() ? 720 : 1280);
    var ih = (img && img.naturalHeight) || (portrait() ? 1280 : 720);
    var scale = Math.max(vw / iw, vh / ih);
    var ox = (vw - iw * scale) / 2;
    var oy = (vh - ih * scale) / 2;
    return {
      x: ox + (xPct / 100) * iw * scale,
      y: oy + (yPct / 100) * ih * scale,
      scale: scale,
      iw: iw,
      ih: ih
    };
  }

  function topbarBottom() {
    var topbar = document.querySelector(".topbar");
    return topbar ? topbar.getBoundingClientRect().bottom : 64;
  }

  function place(el, spec) {
    var pos = portrait() ? spec.port : spec.land;
    var pt = coverPoint(pos[0], pos[1]);
    var size = portrait() ? spec.portSize : spec.landSize;
    if (size) {
      var w = Math.max(44, (size[0] / 100) * pt.iw * pt.scale);
      var h = Math.max(44, (size[1] / 100) * pt.ih * pt.scale);
      el.style.width = Math.round(w) + "px";
      el.style.height = Math.round(h) + "px";
    }
    var x = pt.x;
    var y = pt.y;
    var drawn = !spec.painted;
    if (drawn) {
      var halfW = (el.offsetWidth || 78) / 2;
      var halfH = (el.offsetHeight || 78) / 2;
      var minY = topbarBottom() + halfH + 8;
      x = Math.max(halfW + 6, Math.min(window.innerWidth - halfW - 6, x));
      y = Math.max(minY, Math.min(window.innerHeight - halfH - 8, y));
    }
    el.style.left = x + "px";
    el.style.top = y + "px";
  }

  function placeMoon() {
    if (!moonBtn) return;
    var half = (moonBtn.offsetWidth || 78) / 2;
    var y = Math.max(topbarBottom() + half + 10, window.innerHeight * (portrait() ? 0.24 : 0.2));
    moonBtn.style.top = y + "px";
    moonBtn.style.left = "50%";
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
        drop.style.left = (rect.left + rect.width * 0.18 + (index % 5) * (rect.width * 0.14)) + "px";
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

  function puffVolcano(el, spec) {
    noiseBurst(0.7, 0.06, 500);
    tone(140, 0.3, "sine", 0.04, 80);
    var crater = portrait() ? (spec && spec.portCrater) : (spec && spec.landCrater);
    var origin = crater ? coverPoint(crater[0], crater[1]) : null;
    var rect = el.getBoundingClientRect();
    var cx = origin ? origin.x : (rect.left + rect.width / 2);
    var cy = origin ? origin.y : (rect.top + rect.height * 0.2);
    for (var i = 0; i < 6; i++) {
      (function (index) {
        var puff = document.createElement("span");
        puff.className = "volcano-puff";
        puff.style.left = (cx + (index - 3) * 8) + "px";
        puff.style.top = cy + "px";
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
    placeMoon();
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
      else if (spec.kind === "volcano") puffVolcano(el, spec);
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
      btn.className = "hotspot hotspot-" + spec.kind + (spec.painted ? " is-painted" : "");
      btn.setAttribute("data-hotspot", spec.id);
      btn.setAttribute("aria-label", uiText(spec.id, spec.id));
      btn.setAttribute("title", uiText(spec.id, spec.id));
      btn.innerHTML = spec.html || "";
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
    placeMoon();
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
    node.style.left = (12 + Math.random() * 72) + "%";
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

  function bindBgLayout() {
    ["bgLand", "bgPort"].forEach(function (id) {
      var img = document.getElementById(id);
      if (!img) return;
      img.addEventListener("load", layout);
    });
  }

  function init(options) {
    host = options || {};
    world = document.getElementById("world");
    bubblesEl = document.getElementById("bubbles");
    nightLayer = document.getElementById("nightLayer");
    moonBtn = document.getElementById("moonBtn");
    starsEl = document.getElementById("stars");
    try {
      debugHotspots = /(?:\?|&)hotspots=1(?:&|$)/.test(window.location.search || "");
    } catch (err) {
      debugHotspots = false;
    }
    if (debugHotspots) document.documentElement.classList.add("debug-hotspots");
    makeStars();
    bindBgLayout();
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
