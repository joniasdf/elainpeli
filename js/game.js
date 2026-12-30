(function () {
  "use strict";

  var SPRITES = window.ELAIN_SPRITES || {};
  var THEMES = window.TAPTITAPTAP_THEMES || [];
  var yard = document.getElementById("yard");
  var fx = document.getElementById("fx");
  var soundBtn = document.getElementById("soundBtn");
  var resetBtn = document.getElementById("resetBtn");
  var fullBtn = document.getElementById("fullBtn");
  var themeBar = document.getElementById("themeBar");
  var bgLand = document.getElementById("bgLand");
  var bgPort = document.getElementById("bgPort");
  var scene = document.getElementById("scene");
  var drawApi = window.TaptitaptapDraw;
  var henApi = window.TaptitaptapHen;
  var DRAW_WHITE_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="6" width="26" height="34" rx="3.5" fill="#ffffff" stroke="#c5ccd6" stroke-width="2"/><path d="M14 27c4.2-9.5 8.2-3.4 12.4-11.2 2.6-4.8 7.2-1.6 9.2 3.4" fill="none" stroke="#ff5a7a" stroke-width="3.1" stroke-linecap="round"/><path d="M15 33.5c5.6-3.2 10.2 2.2 16.4-3.6" fill="none" stroke="#3d8bff" stroke-width="3.1" stroke-linecap="round"/><rect x="29.5" y="8" width="7.2" height="20" rx="2" transform="rotate(28 33.1 18)" fill="#ffcc33" stroke="#d89a18" stroke-width="1.2"/><path d="M34.8 26.6l3.4 2.2-2.8 1.4z" fill="#f4e2b0"/></svg>';
  var DRAW_BLACK_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="8" width="36" height="31" rx="4.5" fill="#161922" stroke="#6d7cff" stroke-width="2"/><path d="M13 28c4.8-11.4 9.2-2.6 14.2-10.6 2.8-4.6 7.4.2 9.4 5.6" fill="none" stroke="#5dffb0" stroke-width="3.2" stroke-linecap="round"/><path d="M14 33.2c6.6-2.2 11.2 3.2 18.2-4.6" fill="none" stroke="#ff6ad5" stroke-width="3.2" stroke-linecap="round"/><circle cx="34.5" cy="16.5" r="1.7" fill="#ffe14a"/></svg>';
  var HEN_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="22" cy="26" rx="13" ry="12" fill="#ffe14a" stroke="#1a1a1a" stroke-width="2.2"/><path d="M16 16l-1.4-6 3.2 4.2 1.6-6.2 2.2 5.6 3.2-5.4.2 6.2" fill="#e23b3b" stroke="#1a1a1a" stroke-width="1.6" stroke-linejoin="round"/><circle cx="27.5" cy="23.5" r="1.5" fill="#1a1a1a"/><path d="M33 24.5l7 2.2-7 2.2z" fill="#ff9a3c" stroke="#1a1a1a" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="36.5" cy="34.5" rx="5.2" ry="6.6" fill="#f4eedc" stroke="#1a1a1a" stroke-width="1.8"/></svg>';

  var soundOn = true;
  var audioUnlocked = false;
  var audioCtx = null;
  var currentAudio = null;
  var currentWord = null;
  var soundGeneration = 0;
  var currentThemeId = "farm";
  var themeCache = {};
  var players = {};
  var objects = [];
  var drags = {};
  var DRAG_THRESHOLD = 24;
  var HIT_SCALE = 1.32;
  var parentApi = window.TaptitaptapParent;
  var worldApi = window.TaptitaptapWorld;
  var gentleReturnTimers = [];
  var extinguishTimers = [];
  var eatTimers = [];
  var eatFrames = [];
  var eatGeneration = 0;
  var forcedMealReaction = null;
  var CHOMP_MS = 920;

  try {
    var saved = localStorage.getItem("taptitaptap-sound") || localStorage.getItem("elainpiha-sound");
    if (saved === "off") soundOn = false;
  } catch (err) {}

  function themeById(id) {
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === id) return THEMES[i];
    }
    return THEMES[0];
  }

  function uiText(key, fallback) {
    if (window.TaptitaptapI18n && window.TaptitaptapI18n.t) return window.TaptitaptapI18n.t(key);
    return fallback;
  }

  function setSoundButton() {
    soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false");
    soundBtn.setAttribute("aria-label", soundOn ? uiText("soundOn", "Sound on") : uiText("soundOff", "Sound off"));
    soundBtn.setAttribute("title", uiText("soundHint", "Triple tap to turn sound on or off"));
    soundBtn.classList.toggle("is-muted", !soundOn);
  }

  function applyUiLabels() {
    setSoundButton();
    if (window.TaptitaptapI18n && window.TaptitaptapI18n.apply) window.TaptitaptapI18n.apply();
    var buttons = themeBar.querySelectorAll(".theme-btn");
    for (var i = 0; i < buttons.length; i++) {
      var id = buttons[i].getAttribute("data-theme");
      var title = window.TaptitaptapI18n && window.TaptitaptapI18n.themeTitle
        ? window.TaptitaptapI18n.themeTitle(id)
        : (themeById(id) && themeById(id).title) || id;
      buttons[i].setAttribute("aria-label", title);
      buttons[i].setAttribute("title", title);
    }
    objects.forEach(function (obj) {
      var player = players[obj.id];
      if (!player) return;
      var name = window.TaptitaptapI18n && window.TaptitaptapI18n.objectName
        ? window.TaptitaptapI18n.objectName(obj.id)
        : obj.name;
      player.el.setAttribute("aria-label", name);
    });
    Object.keys(themeCache).forEach(function (themeId) {
      var map = themeCache[themeId];
      Object.keys(map).forEach(function (id) {
        var player = map[id];
        if (!player) return;
        var name = window.TaptitaptapI18n && window.TaptitaptapI18n.objectName
          ? window.TaptitaptapI18n.objectName(id)
          : player.obj.name;
        player.el.setAttribute("aria-label", name);
      });
    });
  }

  function getAudioCtx() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    var ctx = getAudioCtx();
    if (!ctx) return;
    var buffer = ctx.createBuffer(1, 1, 22050);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start(0);
  }

  function tone(freq, duration, type, gainValue, slideTo) {
    if (!soundOn || isSleeping()) return;
    var ctx = getAudioCtx();
    if (!ctx) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainValue || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function noiseBurst(duration, gainValue, filterFreq) {
    if (!soundOn || isSleeping()) return;
    var ctx = getAudioCtx();
    if (!ctx) return;
    var length = Math.floor(ctx.sampleRate * duration);
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq || 900;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue || 0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  function playCrashSound() {
    noiseBurst(0.22, 0.22, 700);
    tone(220, 0.18, "square", 0.08, 90);
    setTimeout(function () { tone(160, 0.16, "triangle", 0.07, 70); }, 70);
  }

  function playWaterSound() {
    noiseBurst(1.45, 0.12, 1800);
    tone(620, 0.4, "sine", 0.04, 280);
  }

  function playNomSound() {
    tone(180, 0.12, "square", 0.09, 90);
    setTimeout(function () { tone(150, 0.14, "square", 0.08, 70); }, 140);
    setTimeout(function () { tone(240, 0.16, "triangle", 0.07, 120); }, 280);
  }

  function playChompBite(when, pitch) {
    if (!soundOn || isSleeping()) return;
    var ctx = getAudioCtx();
    if (!ctx) return;
    var now = ctx.currentTime + (when || 0);
    var length = Math.floor(ctx.sampleRate * 0.09);
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(pitch || 1400, now);
    filter.Q.value = 1.4;
    var noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.22, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    src.start(now);

    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime((pitch || 1400) * 0.12, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.1);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  function playGulpSound(when) {
    if (!soundOn || isSleeping()) return;
    var ctx = getAudioCtx();
    if (!ctx) return;
    var now = ctx.currentTime + (when || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.18);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);

    var osc2 = ctx.createOscillator();
    var gain2 = ctx.createGain();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(180, now + 0.08);
    osc2.frequency.exponentialRampToValueAtTime(70, now + 0.26);
    gain2.gain.setValueAtTime(0.0001, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.1, now + 0.11);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.3);
  }

  function playChompSound() {
    playChompBite(0, 1500);
    playChompBite(0.22, 1280);
    playChompBite(0.44, 1180);
    playGulpSound(0.68);
    setTimeout(function () { tone(210, 0.12, "triangle", 0.06, 140); }, 860);
  }

  function playBurpSound() {
    if (!soundOn || isSleeping() || parentSetting("burpFart") === false) return;
    var ctx = getAudioCtx();
    if (!ctx) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(148, now + 0.1);
    osc.frequency.exponentialRampToValueAtTime(74, now + 0.34);
    osc.frequency.linearRampToValueAtTime(52, now + 0.58);

    var lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 13;
    var lfoGain = ctx.createGain();
    lfoGain.gain.value = 16;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    var formant = ctx.createBiquadFilter();
    formant.type = "bandpass";
    formant.frequency.setValueAtTime(260, now);
    formant.frequency.linearRampToValueAtTime(430, now + 0.18);
    formant.frequency.linearRampToValueAtTime(170, now + 0.56);
    formant.Q.value = 5.2;

    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.13, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc.connect(formant);
    formant.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.62);
    lfo.stop(now + 0.62);

    for (var i = 0; i < 6; i++) {
      (function (index) {
        var bubble = ctx.createOscillator();
        var bubbleGain = ctx.createGain();
        var start = now + 0.06 + index * 0.07;
        bubble.type = "sine";
        bubble.frequency.setValueAtTime(210 + index * 18, start);
        bubble.frequency.exponentialRampToValueAtTime(90, start + 0.08);
        bubbleGain.gain.setValueAtTime(0.0001, start);
        bubbleGain.gain.exponentialRampToValueAtTime(0.07, start + 0.015);
        bubbleGain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
        bubble.connect(bubbleGain);
        bubbleGain.connect(ctx.destination);
        bubble.start(start);
        bubble.stop(start + 0.1);
      })(i);
    }
  }

  function playFartSound() {
    if (!soundOn || isSleeping() || parentSetting("burpFart") === false) return;
    var ctx = getAudioCtx();
    if (!ctx) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(86, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.28);
    osc.frequency.linearRampToValueAtTime(48, now + 0.52);

    var pulse = ctx.createOscillator();
    pulse.type = "square";
    pulse.frequency.setValueAtTime(92, now);
    pulse.frequency.linearRampToValueAtTime(58, now + 0.5);

    var sputter = ctx.createOscillator();
    sputter.type = "square";
    sputter.frequency.setValueAtTime(22, now);
    sputter.frequency.linearRampToValueAtTime(14, now + 0.5);
    var sputterGain = ctx.createGain();
    sputterGain.gain.value = 0.45;

    var mix = ctx.createGain();
    mix.gain.value = 0.55;
    var pulseMix = ctx.createGain();
    pulseMix.gain.value = 0.28;

    var filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.5);
    filter.Q.value = 3.4;

    var amp = ctx.createGain();
    amp.gain.value = 0.7;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.2, now + 0.03);
    gain.gain.setValueAtTime(0.16, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

    sputter.connect(sputterGain);
    sputterGain.connect(amp.gain);
    osc.connect(mix);
    pulse.connect(pulseMix);
    mix.connect(filter);
    pulseMix.connect(filter);
    filter.connect(amp);
    amp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    pulse.start(now);
    sputter.start(now);
    osc.stop(now + 0.58);
    pulse.stop(now + 0.58);
    sputter.stop(now + 0.58);
  }

  function playKissSound() {
    tone(880, 0.12, "sine", 0.08, 1320);
    setTimeout(function () { tone(660, 0.22, "triangle", 0.06, 990); }, 90);
    setTimeout(function () { tone(990, 0.28, "sine", 0.05, 1320); }, 180);
  }

  function playPopSound() {
    tone(420, 0.12, "sine", 0.08, 180);
  }

  function parentSetting(key) {
    return parentApi && parentApi.get ? parentApi.get(key) : null;
  }

  function isSleeping() {
    return !!(parentApi && parentApi.isSleeping && parentApi.isSleeping());
  }

  function isDragging() {
    for (var id in drags) {
      if (drags[id] && drags[id].dragging) return true;
    }
    return false;
  }

  function stopWord() {
    if (!currentWord) return;
    currentWord.pause();
    currentWord.currentTime = 0;
    currentWord = null;
  }

  function playWord(id) {
    var lang = parentSetting("words");
    if (!soundOn || isSleeping() || !lang || lang === "off") return;
    stopWord();
    var audio = new Audio("assets/audio/words/" + lang + "/" + id + ".mp3");
    audio.preload = "auto";
    currentWord = audio;
    var playPromise = audio.play();
    if (playPromise && playPromise.catch) playPromise.catch(function () {});
  }

  function playSound(id) {
    if (!soundOn || isSleeping()) return;
    stopWord();
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio.onended = null;
    }
    var audio = new Audio("assets/audio/" + id + ".mp3");
    audio.preload = "auto";
    currentAudio = audio;
    soundGeneration += 1;
    var gen = soundGeneration;
    var playedWord = false;
    function afterSound() {
      if (playedWord || gen !== soundGeneration) return;
      playedWord = true;
      playWord(id);
    }
    audio.onended = afterSound;
    var playPromise = audio.play();
    if (playPromise && playPromise.catch) {
      playPromise.catch(function () { afterSound(); });
    }
    setTimeout(afterSound, 4200);
  }

  function playObject(id) {
    playSound(id);
  }

  function playArea() {
    var width = window.innerWidth;
    var height = window.innerHeight;
    var topbar = document.querySelector(".topbar");
    var topLimit = (topbar ? topbar.getBoundingClientRect().bottom : 64) + 8;
    var bottomLimit = height - 10;
    return {
      width: width,
      height: height,
      topLimit: topLimit,
      bottomLimit: bottomLimit,
      leftLimit: 6,
      rightLimit: width - 6
    };
  }

  function clampToPlayArea(x, y, size) {
    var area = playArea();
    var half = size / 2;
    var minX = area.leftLimit + half;
    var maxX = area.rightLimit - half;
    var minY = area.topLimit + half;
    var maxY = area.bottomLimit - half;
    if (maxX < minX) x = area.width / 2;
    else x = Math.min(maxX, Math.max(minX, x));
    if (maxY < minY) y = (area.topLimit + area.bottomLimit) / 2;
    else y = Math.min(maxY, Math.max(minY, y));
    return { x: x, y: y };
  }

  function faceScale(player, dir) {
    var face = player.obj.face || "front";
    if (face === "left") return dir === "right" ? -1 : 1;
    return dir === "left" ? -1 : 1;
  }

  function setFacing(player, dir) {
    player.dir = dir;
    player.el.style.setProperty("--face", String(faceScale(player, dir)));
  }

  function sortDepth(player) {
    if (player.dragging) player.el.style.zIndex = "8000";
    else player.el.style.zIndex = String(10 + Math.round(player.y));
  }

  function applyPosition(player, x, y, size) {
    var area = playArea();
    var spot = clampToPlayArea(x, y, size);
    player.x = spot.x;
    player.y = spot.y;
    player.nx = area.width ? spot.x / area.width : 0.5;
    player.ny = area.height ? spot.y / area.height : 0.5;
    player.el.style.left = spot.x + "px";
    player.el.style.top = spot.y + "px";
    player.el.style.setProperty("--size", Math.round(size) + "px");
    sortDepth(player);
  }

  function defaultSpot(obj, size) {
    var width = window.innerWidth;
    var height = window.innerHeight;
    var portrait = height >= width;
    var area = playArea();
    var pos = portrait ? obj.port : obj.land;
    var half = size / 2;
    var x = Math.min(width - half - 6, Math.max(half + 6, pos[0] / 100 * width));
    var y = Math.min(area.bottomLimit - half, Math.max(area.topLimit + half, pos[1] / 100 * height));
    return { x: x, y: y };
  }

  function layout() {
    var width = window.innerWidth;
    var height = window.innerHeight;
    if (width < 40 || height < 40) return false;

    var portrait = height >= width;
    var area = playArea();
    var preferred = portrait
      ? Math.min(width * 0.30, height * 0.18, 190)
      : Math.min(width * 0.15, height * 0.34, 200);
    var size = Math.max(88, preferred);
    var gap = 8;
    var visible = objects.filter(function (obj) {
      var player = players[obj.id];
      return player && !player.eaten;
    });

    function place(obj, currentSize) {
      var scaled = currentSize * (obj.scale || 1);
      var spot = defaultSpot(obj, scaled);
      return { x: spot.x, y: spot.y, half: scaled / 2, size: scaled };
    }

    function fits(currentSize) {
      var spots = visible.map(function (obj) { return place(obj, currentSize); });
      for (var i = 0; i < spots.length; i++) {
        var a = spots[i];
        if (a.y - a.half < area.topLimit - 1 || a.y + a.half > area.bottomLimit + 1) return false;
        if (a.x - a.half < 2 || a.x + a.half > width - 2) return false;
        for (var j = i + 1; j < spots.length; j++) {
          var b = spots[j];
          var separateX = Math.abs(a.x - b.x) >= (a.size + b.size) / 2 + gap;
          var separateY = Math.abs(a.y - b.y) >= (a.size + b.size) / 2 + gap;
          if (!separateX && !separateY) return false;
        }
      }
      return true;
    }

    while (size > 72 && !fits(size)) size -= 2;

    objects.forEach(function (obj) {
      var player = players[obj.id];
      if (!player) return;
      var scaled = size * (obj.scale || 1);
      player.size = scaled;
      if (player.moved && !player.eaten) {
        applyPosition(player, player.nx * width, player.ny * height, scaled);
      } else if (!player.eaten) {
        var spot = defaultSpot(obj, scaled);
        applyPosition(player, spot.x, spot.y, scaled);
      } else {
        player.el.style.setProperty("--size", Math.round(scaled) + "px");
      }
    });
    if (worldApi && worldApi.layout) worldApi.layout();
    return true;
  }

  function layoutWhenReady() {
    if (drawApi && drawApi.isActive()) {
      drawApi.resize();
      return;
    }
    if (henApi && henApi.isActive()) {
      henApi.resize();
      return;
    }
    if (!layout()) requestAnimationFrame(layoutWhenReady);
  }

  function drawFrame(player, frame) {
    var spec = player.spec;
    var ctx = player.ctx;
    var size = spec.size;
    var col = frame % spec.cols;
    var row = Math.floor(frame / spec.cols);
    ctx.clearRect(0, 0, player.canvas.width, player.canvas.height);
    ctx.drawImage(
      player.sheet,
      col * size,
      row * size,
      size,
      size,
      0,
      0,
      player.canvas.width,
      player.canvas.height
    );
  }

  function stopAnim(player) {
    player.playing = false;
    player.el.classList.remove("is-playing");
    if (player.raf) cancelAnimationFrame(player.raf);
    player.raf = 0;
  }

  function playAnim(player) {
    if (!player.sheetReady) return;
    stopAnim(player);
    player.playing = true;
    player.el.classList.add("is-playing");
    var start = performance.now();
    var spec = player.spec;
    function tick(now) {
      if (!player.playing) return;
      var frame = Math.floor(((now - start) / 1000) * spec.fps);
      if (frame >= spec.frames) {
        drawFrame(player, spec.frames - 1);
        stopAnim(player);
        return;
      }
      drawFrame(player, frame);
      player.raf = requestAnimationFrame(tick);
    }
    player.raf = requestAnimationFrame(tick);
  }

  function spawnFx(className, x, y, extra, life) {
    var node = document.createElement("span");
    node.className = className;
    node.style.left = x + "px";
    node.style.top = y + "px";
    if (extra) extra(node);
    fx.appendChild(node);
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, life || 1300);
    return node;
  }

  function tapSparkles(x, y) {
    spawnFx("ripple", x, y);
    for (var i = 0; i < 7; i++) {
      (function (index) {
        var angle = (Math.PI * 2 * index) / 7;
        spawnFx("sparkle", x + Math.cos(angle) * 10, y + Math.sin(angle) * 10, function (node) {
          node.style.background = ["#fff7b0", "#ffd36a", "#ff9ad5", "#8ee7ff", "#c8ff8a"][index % 5];
        });
      })(i);
    }
  }

  function burstStars(x, y) {
    for (var i = 0; i < 8; i++) {
      (function (index) {
        var angle = (Math.PI * 2 * index) / 8;
        spawnFx("star", x, y, function (node) {
          node.style.setProperty("--sx", Math.cos(angle) * 36 + "px");
          node.style.setProperty("--sy", Math.sin(angle) * 36 + "px");
        });
      })(i);
    }
  }

  function burstHearts(x, y) {
    for (var i = 0; i < 10; i++) {
      (function (index) {
        spawnFx("heart" + (index % 2 ? " is-red" : ""), x, y, function (node) {
          node.style.setProperty("--hx", ((index - 5) * 10) + "px");
          node.style.animationDelay = (index * 0.04) + "s";
        });
      })(i);
    }
  }

  function burstSteam(x, y) {
    for (var i = 0; i < 7; i++) {
      spawnFx("steam", x + (i - 3) * 8, y - 10);
      spawnFx("sparkle", x + (i - 3) * 10, y - 18);
    }
  }

  function addFire(player) {
    if (player.fireEl) return;
    var fire = document.createElement("span");
    fire.className = "fire";
    fire.innerHTML = '<span class="flame flame-a"></span><span class="flame flame-b"></span><span class="flame flame-c"></span><span class="smoke"></span>';
    player.el.appendChild(fire);
    player.fireEl = fire;
    player.burning = true;
  }

  function clearFire(player) {
    if (player.fireEl && player.fireEl.parentNode) player.fireEl.parentNode.removeChild(player.fireEl);
    player.fireEl = null;
    player.burning = false;
  }

  function addMud(player) {
    if (player.mudEl) return;
    var mud = document.createElement("span");
    mud.className = "mud";
    mud.innerHTML = '<span class="mud-wash"></span><span class="mud-blob mud-a"></span><span class="mud-blob mud-b"></span><span class="mud-blob mud-c"></span>';
    player.el.appendChild(mud);
    player.mudEl = mud;
    player.muddy = true;
    player.el.classList.add("is-muddy");
  }

  function clearMud(player) {
    if (player.mudEl && player.mudEl.parentNode) player.mudEl.parentNode.removeChild(player.mudEl);
    player.mudEl = null;
    player.muddy = false;
    player.el.classList.remove("is-muddy");
  }

  function needsWash(player) {
    return !!(player && (player.burning || player.muddy));
  }

  function overlap(a, b, slack) {
    var dx = a.x - b.x;
    var dy = a.y - b.y;
    var limit = ((a.size + b.size) / 2) * (slack || 0.72);
    return (dx * dx + dy * dy) <= limit * limit;
  }

  function nearbyBurning(truck) {
    var found = [];
    var close = false;
    objects.forEach(function (obj) {
      var other = players[obj.id];
      if (!other || other === truck || other.eaten || !needsWash(other)) return;
      found.push(other);
      if (overlap(truck, other, 1.35)) close = true;
    });
    return close ? found : [];
  }

  function findDropTarget(player) {
    var best = null;
    var bestDist = Infinity;
    objects.forEach(function (obj) {
      var other = players[obj.id];
      if (!other || other === player || other.eaten) return;
      if (!overlap(player, other, 0.78)) return;
      var dx = player.x - other.x;
      var dy = player.y - other.y;
      var dist = dx * dx + dy * dy;
      if (dist < bestDist) {
        best = other;
        bestDist = dist;
      }
    });
    return best;
  }

  function separate(a, b) {
    var dx = a.x - b.x;
    var dy = a.y - b.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 1) {
      dx = 1;
      dy = 0;
      dist = 1;
    }
    var push = Math.max(36, (a.size + b.size) * 0.38);
    applyPosition(a, a.x + (dx / dist) * push, a.y + (dy / dist) * push, a.size);
    applyPosition(b, b.x - (dx / dist) * push, b.y - (dy / dist) * push, b.size);
    a.moved = true;
    b.moved = true;
  }

  function standBeside(mover, target) {
    var side = mover.x < target.x ? -1 : 1;
    if (Math.abs(mover.x - target.x) < 8) side = mover.dir === "left" ? 1 : -1;
    var gap = Math.max(42, (mover.size + target.size) * 0.42);
    applyPosition(mover, target.x + side * gap, target.y, mover.size);
    mover.moved = true;
    setFacing(mover, target.x >= mover.x ? "right" : "left");
  }

  function crashVehicles(a, b) {
    playCrashSound();
    burstStars((a.x + b.x) / 2, (a.y + b.y) / 2);
    a.el.classList.add("is-crash");
    b.el.classList.add("is-crash");
    setTimeout(function () {
      a.el.classList.remove("is-crash");
      b.el.classList.remove("is-crash");
    }, 450);
    separate(a, b);
    if (parentSetting("gentle")) {
      addMud(a);
      addMud(b);
    } else {
      addFire(a);
      addFire(b);
    }
  }

  function sprayWater(truck, targets) {
    playWaterSound();
    playAnim(truck);
    truck.el.classList.add("is-busy");
    if (targets[0] && overlap(truck, targets[0], 0.95)) standBeside(truck, targets[0]);
    targets.forEach(function (target) {
      setFacing(truck, target.x >= truck.x ? "right" : "left");
      if (target.fireEl) target.fireEl.classList.add("is-out");
      if (target.mudEl) target.mudEl.classList.add("is-out");
      var start = performance.now();
      function drip(now) {
        if (now - start > 1400) return;
        var t = (now - start) / 1400;
        var x = truck.x + (target.x - truck.x) * t;
        var y = truck.y - 20 + (target.y - truck.y) * t - Math.sin(t * Math.PI) * 46;
        spawnFx("droplet", x, y, function (node) {
          node.style.setProperty("--dx", ((target.x - truck.x) * 0.08) + "px");
          node.style.setProperty("--dy", "18px");
        });
        requestAnimationFrame(drip);
      }
      requestAnimationFrame(drip);
    });
    var timer = setTimeout(function () {
      targets.forEach(function (target) {
        burstSteam(target.x, target.y - target.size * 0.2);
        clearFire(target);
        clearMud(target);
      });
      truck.el.classList.remove("is-busy");
      if (worldApi && worldApi.spawnBubbles) worldApi.spawnBubbles(3);
    }, 1500);
    extinguishTimers.push(timer);
  }

  function laterEat(fn, ms) {
    var gen = eatGeneration;
    var timer = setTimeout(function () {
      if (gen !== eatGeneration) return;
      fn();
    }, ms);
    eatTimers.push(timer);
    return timer;
  }

  function facingSign(player) {
    return player.dir === "left" ? -1 : 1;
  }

  function mouthPoint(player) {
    var face = facingSign(player);
    return {
      x: player.x + face * player.size * 0.36,
      y: player.y - player.size * 0.06
    };
  }

  function tailPoint(player) {
    var face = facingSign(player);
    return {
      x: player.x - face * player.size * 0.42,
      y: player.y + player.size * 0.16
    };
  }

  function burstBite(x, y, face) {
    spawnFx("bite-burst", x, y, function (node) {
      node.style.setProperty("--bite-dir", String(face));
      node.innerHTML = '<span class="bite-line bite-line-a"></span><span class="bite-line bite-line-b"></span><span class="bite-star"></span><span class="bite-star bite-star-b"></span><span class="bite-star bite-star-c"></span>';
    }, 1100);
    burstStars(x, y);
    for (var i = 0; i < 10; i++) {
      (function (index) {
        var angle = (-0.9 + index * 0.2) * face;
        spawnFx("crumb", x, y, function (node) {
          node.style.setProperty("--cx", Math.cos(angle) * (28 + index * 6) * face + "px");
          node.style.setProperty("--cy", (16 + (index % 4) * 10) + "px");
          node.style.animationDelay = (index * 0.03) + "s";
        }, 1100);
      })(i);
    }
  }

  function burstSwallow(x, y) {
    spawnFx("swallow-pop", x, y, null, 700);
    burstStars(x, y);
  }

  function burstBurp(player) {
    var mouth = mouthPoint(player);
    var face = facingSign(player);
    for (var i = 0; i < 7; i++) {
      (function (index) {
        spawnFx("burp-puff" + (index % 2 ? " is-white" : ""), mouth.x, mouth.y, function (node) {
          node.style.setProperty("--bx", (face * (22 + index * 12)) + "px");
          node.style.setProperty("--by", (-36 - index * 14) + "px");
          node.style.animationDelay = (index * 0.05) + "s";
          node.style.width = (28 + (index % 3) * 12) + "px";
          node.style.height = (24 + (index % 3) * 10) + "px";
        }, 1800);
      })(i);
    }
  }

  function burstFart(player) {
    var tail = tailPoint(player);
    var face = facingSign(player);
    for (var i = 0; i < 6; i++) {
      (function (index) {
        spawnFx("fart-puff", tail.x, tail.y, function (node) {
          node.style.setProperty("--fxp", (-face * (20 + index * 14)) + "px");
          node.style.setProperty("--fyp", (8 + (index % 3) * 10 - index * 5) + "px");
          node.style.animationDelay = (index * 0.05) + "s";
          node.style.width = (34 + (index % 3) * 12) + "px";
          node.style.height = (26 + (index % 3) * 10) + "px";
        }, 1800);
      })(i);
    }
    for (var j = 0; j < 4; j++) {
      (function (index) {
        spawnFx("fart-squiggle", tail.x, tail.y, function (node) {
          node.style.setProperty("--fxp", (-face * (30 + index * 16)) + "px");
          node.style.setProperty("--fyp", (-10 + index * 9) + "px");
          node.style.animationDelay = (0.04 + index * 0.06) + "s";
        }, 1400);
      })(j);
    }
  }

  function pickMealReaction() {
    if (forcedMealReaction) {
      var forced = forcedMealReaction;
      forcedMealReaction = null;
      return forced;
    }
    var roll = Math.random();
    if (roll < 0.35) return "burp";
    if (roll < 0.7) return "fart";
    return "wiggle";
  }

  function playMealReaction(eater) {
    if (!eater || eater.eaten) return;
    var kind = pickMealReaction();
    eater.el.classList.remove("is-tummy");
    if (kind === "burp" && parentSetting("burpFart") !== false) {
      playBurpSound();
      burstBurp(eater);
      eater.el.classList.add("is-burp");
      laterEat(function () {
        eater.el.classList.remove("is-burp", "is-busy", "is-lunge", "is-chomp");
      }, 900);
      return;
    }
    if (kind === "fart" && parentSetting("burpFart") !== false) {
      playFartSound();
      burstFart(eater);
      eater.el.classList.add("is-fart");
      laterEat(function () {
        eater.el.classList.remove("is-fart", "is-busy", "is-lunge", "is-chomp");
      }, 900);
      return;
    }
    eater.el.classList.add("is-happy");
    laterEat(function () {
      eater.el.classList.remove("is-happy", "is-busy", "is-lunge", "is-chomp");
    }, 780);
  }

  function pullPreyIntoMouth(eater, prey, duration) {
    var gen = eatGeneration;
    var startX = prey.x;
    var startY = prey.y;
    var start = performance.now();
    prey.el.classList.add("is-being-eaten");
    function tick(now) {
      if (gen !== eatGeneration || !prey.eaten || prey.el.classList.contains("is-eaten")) return;
      var t = Math.min(1, (now - start) / duration);
      var ease = t * t * (3 - 2 * t);
      var mouth = mouthPoint(eater);
      applyPosition(
        prey,
        startX + (mouth.x - startX) * ease,
        startY + (mouth.y - startY) * ease,
        prey.size
      );
      prey.el.style.setProperty("--eat-scale", String(1 - 0.88 * ease));
      prey.el.style.opacity = String(1 - 0.15 * ease);
      if (t < 1) eatFrames.push(requestAnimationFrame(tick));
    }
    eatFrames.push(requestAnimationFrame(tick));
  }

  function lungeToward(eater, prey) {
    var dx = prey.x - eater.x;
    var dy = prey.y - eater.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1;
    var step = Math.min(26, Math.max(10, dist * 0.18));
    applyPosition(eater, eater.x + (dx / dist) * step, eater.y + (dy / dist) * step * 0.35, eater.size);
    eater.moved = true;
    eater.el.style.setProperty("--lunge-x", ((dx / dist) * 14) + "px");
    eater.el.style.setProperty("--lunge-y", ((dy / dist) * 8) + "px");
  }

  function eatDinosaur(eater, prey) {
    if (!eater || !prey || prey.eaten) return;
    var faceDir = prey.x >= eater.x ? "right" : "left";
    setFacing(eater, faceDir);
    lungeToward(eater, prey);
    playChompSound();
    playAnim(eater);
    eater.el.classList.add("is-busy", "is-lunge", "is-chomp");
    prey.eaten = true;
    prey.el.classList.add("is-busy");
    pullPreyIntoMouth(eater, prey, CHOMP_MS);

    laterEat(function () {
      var mouth = mouthPoint(eater);
      burstBite(mouth.x, mouth.y, facingSign(eater));
    }, 80);
    laterEat(function () {
      var mouth = mouthPoint(eater);
      burstBite(mouth.x, mouth.y, facingSign(eater));
    }, 300);
    laterEat(function () {
      var mouth = mouthPoint(eater);
      burstBite(mouth.x, mouth.y, facingSign(eater));
    }, 520);

    laterEat(function () {
      var mouth = mouthPoint(eater);
      burstSwallow(mouth.x, mouth.y);
      prey.el.classList.add("is-eaten");
      prey.el.classList.remove("is-being-eaten", "is-busy", "is-eaten-pop");
      prey.el.style.opacity = "";
      prey.el.style.removeProperty("--eat-scale");
      eater.el.classList.remove("is-chomp");
      eater.el.classList.add("is-tummy", "is-plump");
    }, CHOMP_MS);

    laterEat(function () {
      eater.el.classList.remove("is-plump");
    }, CHOMP_MS + 520);

    var reactionDelay = 600 + Math.random() * 300;
    laterEat(function () {
      playMealReaction(eater);
    }, CHOMP_MS + reactionDelay);

    if (!eater.belly) eater.belly = [];
    eater.belly.push(prey.obj.id);
    if (parentSetting("gentle")) {
      var timer = laterEat(function () {
        popPreyBack(eater);
      }, 4200);
      gentleReturnTimers.push(timer);
    }
  }

  function popPreyBack(eater) {
    if (!eater || !eater.belly || !eater.belly.length) return false;
    var preyId = eater.belly.pop();
    var prey = players[preyId];
    if (!prey) return false;
    prey.eaten = false;
    prey.moved = true;
    prey.el.classList.remove("is-eaten", "is-eaten-pop", "is-being-eaten", "is-busy");
    prey.el.style.opacity = "";
    prey.el.style.removeProperty("--eat-scale");
    applyPosition(prey, eater.x + (eater.dir === "left" ? -1 : 1) * Math.max(48, eater.size * 0.55), eater.y, prey.size);
    prey.el.classList.add("is-drop");
    playPopSound();
    burstStars(prey.x, prey.y);
    playSound(prey.obj.id);
    if (!eater.belly.length) eater.el.classList.remove("is-tummy", "is-plump");
    return true;
  }

  function hugKiss(a, b) {
    playKissSound();
    playAnim(a);
    playAnim(b);
    standBeside(a, b);
    b.moved = true;
    setFacing(a, b.x >= a.x ? "right" : "left");
    setFacing(b, a.x >= b.x ? "right" : "left");
    a.el.style.setProperty("--lean", (b.x >= a.x ? 12 : -12) + "px");
    b.el.style.setProperty("--lean", (a.x >= b.x ? 12 : -12) + "px");
    a.el.classList.add("is-busy", "is-hug");
    b.el.classList.add("is-busy", "is-hug");
    burstHearts((a.x + b.x) / 2, (a.y + b.y) / 2 - 20);
    if (worldApi && worldApi.spawnBubbles) worldApi.spawnBubbles(3);
    setTimeout(function () {
      a.el.classList.remove("is-busy", "is-hug");
      b.el.classList.remove("is-busy", "is-hug");
    }, 760);
  }

  function handleDropInteraction(player) {
    var theme = themeById(currentThemeId);
    if (theme.id === "vehicles") {
      if (player.obj.id === "firetruck") {
        var burning = nearbyBurning(player);
        if (burning.length) {
          sprayWater(player, burning);
          return true;
        }
      } else {
        var truck = players.firetruck;
        if (truck && needsWash(player) && overlap(player, truck, 1.15)) {
          sprayWater(truck, nearbyBurning(truck).length ? nearbyBurning(truck) : [player]);
          return true;
        }
      }
      var other = findDropTarget(player);
      if (!other) return false;
      if (player.obj.id === "firetruck" && needsWash(other)) {
        sprayWater(player, nearbyBurning(player).length ? nearbyBurning(player) : [other]);
        return true;
      }
      crashVehicles(player, other);
      return true;
    }
    if (theme.id === "dinosaurs") {
      var prey = findDropTarget(player);
      if (!prey) return false;
      eatDinosaur(player, prey);
      return true;
    }
    if (theme.id === "cute") {
      var pal = findDropTarget(player);
      if (!pal) return false;
      hugKiss(player, pal);
      return true;
    }
    return false;
  }

  function bounceDrop(player) {
    player.el.classList.remove("is-drop");
    void player.el.offsetWidth;
    player.el.classList.add("is-drop");
    setTimeout(function () { player.el.classList.remove("is-drop"); }, 400);
  }

  function onTapObject(player) {
    unlockAudio();
    if (parentSetting("gentle") && player.belly && player.belly.length) {
      popPreyBack(player);
      playAnim(player);
      tapSparkles(player.x, player.y);
      return;
    }
    playSound(player.obj.id);
    playAnim(player);
    tapSparkles(player.x, player.y);
  }

  function nearestPlayer(x, y) {
    var best = null;
    var bestDist = Infinity;
    objects.forEach(function (obj) {
      var player = players[obj.id];
      if (!player || player.eaten) return;
      var radius = (player.size || 120) * 0.5 * HIT_SCALE;
      var dx = x - player.x;
      var dy = y - player.y;
      var dist = dx * dx + dy * dy;
      if (dist <= radius * radius && dist < bestDist) {
        best = player;
        bestDist = dist;
      }
    });
    return best;
  }

  function beginDrag(event, player) {
    event.preventDefault();
    unlockAudio();
    if (parentApi && parentApi.startTimerOnPlay) parentApi.startTimerOnPlay();
    try { player.el.setPointerCapture(event.pointerId); } catch (err) {
      try { yard.setPointerCapture(event.pointerId); } catch (err2) {}
    }
    drags[event.pointerId] = {
      player: player,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      originX: player.x,
      originY: player.y,
      dragging: false
    };
  }

  function addObject(obj, index) {
    var spec = SPRITES[obj.id];
    if (!spec) return null;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "animal";
    btn.setAttribute("aria-label", window.TaptitaptapI18n && window.TaptitaptapI18n.objectName ? window.TaptitaptapI18n.objectName(obj.id) : obj.name);
    btn.setAttribute("data-id", obj.id);
    btn.style.setProperty("--delay", (Math.random() * 2.4).toFixed(2) + "s");

    var bob = document.createElement("span");
    bob.className = "idle-bob";
    var flip = document.createElement("span");
    flip.className = "flip";
    var shadow = document.createElement("span");
    shadow.className = "shadow";
    var img = document.createElement("img");
    img.src = "assets/img/" + obj.id + ".png";
    img.alt = "";
    img.draggable = false;
    var canvas = document.createElement("canvas");
    canvas.width = spec.size;
    canvas.height = spec.size;

    flip.appendChild(img);
    flip.appendChild(canvas);
    bob.appendChild(shadow);
    bob.appendChild(flip);
    btn.appendChild(bob);

    var player = {
      obj: obj,
      el: btn,
      canvas: canvas,
      ctx: canvas.getContext("2d"),
      spec: spec,
      sheet: new Image(),
      sheetReady: false,
      playing: false,
      raf: 0,
      moved: false,
      eaten: false,
      burning: false,
      fireEl: null,
      muddy: false,
      mudEl: null,
      belly: [],
      dragging: false,
      x: 0,
      y: 0,
      nx: 0.5,
      ny: 0.5,
      size: 120,
      dir: obj.face === "left" ? "left" : "right"
    };
    player.sheet.onload = function () { player.sheetReady = true; };
    player.sheet.src = "assets/anim/" + obj.id + ".webp";
    setFacing(player, player.dir);

    btn.addEventListener("pointerdown", function (event) {
      if (event.button != null && event.button !== 0) return;
      if (player.eaten || isSleeping()) return;
      var hit = nearestPlayer(event.clientX, event.clientY) || player;
      if (hit.eaten) return;
      beginDrag(event, hit);
    });
    return player;
  }

  function ensureTheme(theme) {
    if (themeCache[theme.id]) return themeCache[theme.id];
    var map = {};
    theme.objects.forEach(function (obj, index) {
      map[obj.id] = addObject(obj, index);
    });
    themeCache[theme.id] = map;
    return map;
  }

  function clearEatWork() {
    eatGeneration += 1;
    eatTimers.forEach(function (timer) { clearTimeout(timer); });
    eatTimers = [];
    gentleReturnTimers.forEach(function (timer) { clearTimeout(timer); });
    gentleReturnTimers = [];
    eatFrames.forEach(function (frame) { cancelAnimationFrame(frame); });
    eatFrames = [];
    forcedMealReaction = null;
  }

  function clearEffects() {
    fx.innerHTML = "";
    extinguishTimers.forEach(function (timer) { clearTimeout(timer); });
    extinguishTimers = [];
    clearEatWork();
  }

  function resetThemeState() {
    clearEatWork();
    objects.forEach(function (obj) {
      var player = players[obj.id];
      if (!player) return;
      stopAnim(player);
      clearFire(player);
      clearMud(player);
      player.eaten = false;
      player.moved = false;
      player.dragging = false;
      player.belly = [];
      player.el.classList.remove("is-eaten", "is-eaten-pop", "is-dragging", "is-busy", "is-crash", "is-chomp", "is-plump", "is-hug", "is-drop", "is-lunge", "is-tummy", "is-being-eaten", "is-burp", "is-fart", "is-happy", "is-muddy");
      player.el.style.opacity = "";
      player.el.style.removeProperty("--eat-scale");
      player.el.style.removeProperty("--lunge-x");
      player.el.style.removeProperty("--lunge-y");
      setFacing(player, obj.face === "left" ? "left" : "right");
    });
    clearEffects();
    drags = {};
    if (worldApi && worldApi.reset) worldApi.reset();
    layoutWhenReady();
  }

  function markThemeButtons(id) {
    var buttons = themeBar.querySelectorAll(".theme-btn");
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].getAttribute("data-theme") === id;
      buttons[i].classList.toggle("is-active", active);
      buttons[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  function showTheme(id) {
    var theme = themeById(id);
    if (drawApi && drawApi.isActive()) drawApi.leave();
    if (henApi && henApi.isActive()) henApi.leave();
    currentThemeId = theme.id;
    if (theme.kind === "hen") {
      yard.innerHTML = "";
      players = {};
      objects = [];
      drags = {};
      clearEffects();
      if (worldApi && worldApi.show) worldApi.show(theme.id);
      if (henApi) henApi.enter();
      markThemeButtons(theme.id);
      return;
    }
    if (theme.kind === "draw") {
      yard.innerHTML = "";
      players = {};
      objects = [];
      drags = {};
      clearEffects();
      if (worldApi && worldApi.show) worldApi.show(theme.id);
      if (drawApi) drawApi.enter(theme.id);
      markThemeButtons(theme.id);
      return;
    }
    bgLand.src = theme.bgLand;
    bgPort.src = theme.bgPort;
    yard.innerHTML = "";
    players = ensureTheme(theme);
    objects = theme.objects;
    objects.forEach(function (obj) {
      if (players[obj.id]) yard.appendChild(players[obj.id].el);
    });
    markThemeButtons(theme.id);
    if (worldApi && worldApi.show) worldApi.show(theme.id);
    resetThemeState();
  }

  function buildThemeBar() {
    THEMES.forEach(function (theme) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-btn";
      btn.setAttribute("data-theme", theme.id);
      var themeTitle = window.TaptitaptapI18n && window.TaptitaptapI18n.themeTitle ? window.TaptitaptapI18n.themeTitle(theme.id) : theme.title;
      btn.setAttribute("aria-label", themeTitle);
      btn.setAttribute("title", themeTitle);
      btn.setAttribute("aria-pressed", "false");
      if (theme.kind === "draw") {
        btn.innerHTML = theme.id === "draw-black" ? DRAW_BLACK_ICON : DRAW_WHITE_ICON;
      } else if (theme.kind === "hen") {
        btn.innerHTML = HEN_ICON;
      } else {
        var img = document.createElement("img");
        img.src = "assets/img/" + theme.preview + ".png";
        img.alt = "";
        img.draggable = false;
        btn.appendChild(img);
      }
      btn.addEventListener("click", function () {
        unlockAudio();
        showTheme(theme.id);
      });
      themeBar.appendChild(btn);
    });
  }

  function onPointerMove(event) {
    var drag = drags[event.pointerId];
    if (!drag) return;
    event.preventDefault();
    var dx = event.clientX - drag.startX;
    var dy = event.clientY - drag.startY;
    if (!drag.dragging) {
      if ((dx * dx + dy * dy) < DRAG_THRESHOLD * DRAG_THRESHOLD) return;
      drag.dragging = true;
      drag.player.moved = true;
      drag.player.dragging = true;
      drag.player.el.classList.add("is-dragging");
      sortDepth(drag.player);
    }
    if (event.clientX - drag.lastX > 4) setFacing(drag.player, "right");
    else if (event.clientX - drag.lastX < -4) setFacing(drag.player, "left");
    drag.lastX = event.clientX;
    applyPosition(drag.player, drag.originX + dx, drag.originY + dy, drag.player.size || 120);
  }

  function finishDrag(event, cancelled) {
    var drag = drags[event.pointerId];
    if (!drag) return;
    delete drags[event.pointerId];
    drag.player.dragging = false;
    drag.player.el.classList.remove("is-dragging");
    sortDepth(drag.player);
    if (cancelled) return;
    if (!drag.dragging) {
      onTapObject(drag.player);
      return;
    }
    playPopSound();
    bounceDrop(drag.player);
    handleDropInteraction(drag.player);
  }

  function onYardPointerDown(event) {
    if (isSleeping()) return;
    if (event.target !== yard && event.target !== fx) return;
    var hit = nearestPlayer(event.clientX, event.clientY);
    if (hit) {
      beginDrag(event, hit);
      return;
    }
    tapSparkles(event.clientX, event.clientY);
  }

  function isAndroidWebView() {
    var ua = navigator.userAgent || "";
    return /; wv\)/.test(ua) || /file:\/\/\/android_asset\//.test(location.href);
  }

  function toggleSound() {
    unlockAudio();
    soundOn = !soundOn;
    if (!soundOn) {
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      }
      stopWord();
    }
    try { localStorage.setItem("taptitaptap-sound", soundOn ? "on" : "off"); } catch (err) {}
    setSoundButton();
    if (henApi && henApi.onSound) henApi.onSound();
  }

  function doReset() {
    unlockAudio();
    if (drawApi && drawApi.isActive()) {
      drawApi.clear();
      return;
    }
    if (henApi && henApi.isActive()) {
      henApi.reset();
      return;
    }
    resetThemeState();
  }

  function toggleFullscreen() {
    var root = document.documentElement;
    var active = document.fullscreenElement || document.webkitFullscreenElement;
    if (active) {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } else if (root.requestFullscreen) root.requestFullscreen();
    else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
  }

  if (drawApi) {
    drawApi.init({
      canvas: document.getElementById("drawCanvas"),
      palette: document.getElementById("drawPalette"),
      scene: scene,
      fx: fx,
      unlockAudio: unlockAudio,
      soundOn: function () { return soundOn && !isSleeping(); },
      paletteVisible: function () { return !!parentSetting("palette"); }
    });
  }

  if (worldApi) {
    worldApi.init({
      unlockAudio: unlockAudio,
      soundOn: function () { return soundOn && !isSleeping(); },
      getAudioCtx: getAudioCtx,
      playObject: playObject,
      isDragging: isDragging,
      isSleeping: isSleeping,
      bubblesOn: function () { return parentSetting("bubbles") !== false; }
    });
  }

  if (henApi) {
    henApi.init({
      canvas: document.getElementById("henCanvas"),
      score: document.getElementById("henScore"),
      scene: scene,
      unlockAudio: unlockAudio,
      soundOn: function () { return soundOn && !isSleeping(); },
      musicOn: function () { return parentSetting("music") !== false; },
      getAudioCtx: getAudioCtx,
      isSleeping: isSleeping
    });
  }

  if (parentApi && parentApi.onChange) {
    parentApi.onChange(function () {
      if (drawApi && drawApi.applySettings) drawApi.applySettings();
      if (henApi && henApi.applySettings) henApi.applySettings();
    });
  }

  if (window.TaptitaptapI18n && window.TaptitaptapI18n.onChange) {
    window.TaptitaptapI18n.onChange(function () {
      applyUiLabels();
      if (drawApi && drawApi.applySettings) drawApi.applySettings();
      if (worldApi && worldApi.applyLabels) worldApi.applyLabels();
    });
  }

  buildThemeBar();
  setSoundButton();
  showTheme("farm");

  var canFull = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  if (!canFull || isAndroidWebView()) fullBtn.hidden = true;

  yard.addEventListener("pointerdown", onYardPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", function (event) { finishDrag(event, false); });
  window.addEventListener("pointercancel", function (event) { finishDrag(event, true); });
  window.addEventListener("resize", layoutWhenReady);
  window.addEventListener("orientationchange", layoutWhenReady);
  window.addEventListener("load", layoutWhenReady);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", layoutWhenReady);
  }

  document.addEventListener("gesturestart", function (event) { event.preventDefault(); });
  document.addEventListener("dblclick", function (event) { event.preventDefault(); });
  document.addEventListener("touchmove", function (event) {
    if ((drawApi && drawApi.isActive()) || Object.keys(drags).length || event.touches.length > 1) event.preventDefault();
  }, { passive: false });

  window.Taptitaptap = {
    theme: function () { return currentThemeId; },
    switchTheme: showTheme,
    toggleSound: toggleSound,
    toggleFullscreen: toggleFullscreen,
    unlockAudio: unlockAudio,
    onSleep: function (sleeping) {
      if (sleeping) {
        if (currentAudio) {
          currentAudio.pause();
          currentAudio.currentTime = 0;
        }
        stopWord();
      }
      if (henApi && henApi.onSleep) henApi.onSleep(sleeping);
    },
    reset: function () {
      doReset();
    },
    drawing: function () {
      if (!drawApi) return null;
      return {
        active: drawApi.isActive(),
        board: drawApi.board(),
        color: drawApi.color(),
        hasInk: drawApi.hasInk()
      };
    },
    hen: function () {
      return henApi && henApi.snapshot ? henApi.snapshot() : null;
    },
    player: function (id) { return players[id]; },
    dropOnto: function (fromId, toId) {
      var from = players[fromId];
      var to = players[toId];
      if (!from || !to) return false;
      from.moved = true;
      applyPosition(from, to.x + Math.max(8, to.size * 0.12), to.y, from.size);
      return handleDropInteraction(from);
    },
    forceMealReaction: function (kind) {
      forcedMealReaction = kind || null;
    },
    mealState: function () {
      return {
        generation: eatGeneration,
        puffs: fx.querySelectorAll(".burp-puff, .fart-puff, .bite-burst, .crumb").length,
        busy: objects.some(function (obj) {
          var player = players[obj.id];
          return player && (player.el.classList.contains("is-chomp") || player.el.classList.contains("is-burp") || player.el.classList.contains("is-fart") || player.el.classList.contains("is-being-eaten"));
        })
      };
    },
    snapshot: function () {
      return objects.map(function (obj) {
        var player = players[obj.id];
        return {
          id: obj.id,
          x: player.x,
          y: player.y,
          eaten: player.eaten,
          burning: player.burning,
          muddy: player.muddy,
          moved: player.moved
        };
      });
    }
  };
})();
