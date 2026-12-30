(function () {
  "use strict";

  var BLUE = "#3f7fd6";
  var BEZEL = "#8b9098";
  var BEZEL_DARK = "#6d727a";
  var MAX_ACTORS = 70;
  var HATCH_AFTER_EGGS = 12;
  var IDLE_HATCH_MS = 3000;
  var IDLE_MIN_EGGS = 4;
  var HEN_RETURN_MS = 30000;
  var BPM = 132;

  var canvas = null;
  var scoreEl = null;
  var scene = null;
  var ctx = null;
  var host = null;
  var active = false;
  var raf = 0;
  var dpr = 1;
  var cssW = 0;
  var cssH = 0;
  var sprites = null;
  var spriteScale = 0;

  var score = 0;
  var eggsLaid = 0;
  var lastTap = 0;
  var lastHenLay = 0;
  var henReturnAt = 0;
  var phase = "play";
  var phaseAt = 0;
  var chaos = false;
  var hatchBatch = [];
  var actors = [];
  var hen = null;
  var nextId = 1;
  var fps = 60;
  var fpsFrames = 0;
  var fpsStamp = 0;
  var cluckAt = 0;
  var musicOn = true;
  var musicTimer = 0;
  var musicStep = 0;
  var musicNext = 0;
  var musicStarted = false;
  var audioCtx = null;

  var MELODY = [
    523.25, 659.25, 783.99, 659.25, 698.46, 659.25, 587.33, 523.25,
    392.00, 523.25, 659.25, 783.99, 880.00, 783.99, 659.25, 523.25,
    587.33, 659.25, 698.46, 783.99, 698.46, 659.25, 587.33, 523.25,
    392.00, 440.00, 493.88, 523.25, 587.33, 523.25, 493.88, 392.00
  ];
  var BASS = [
    130.81, 130.81, 196.00, 196.00, 174.61, 174.61, 196.00, 146.83,
    130.81, 130.81, 164.81, 196.00, 220.00, 196.00, 164.81, 130.81,
    146.83, 164.81, 174.61, 196.00, 174.61, 164.81, 146.83, 130.81,
    98.00, 110.00, 123.47, 130.81, 146.83, 130.81, 123.47, 98.00
  ];

  function nowMs() {
    return performance.now();
  }

  function soundAllowed() {
    if (host && host.isSleeping && host.isSleeping()) return false;
    if (host && host.soundOn) return !!host.soundOn();
    return true;
  }

  function musicAllowed() {
    if (!musicOn) return false;
    if (host && host.musicOn) musicOn = host.musicOn() !== false;
    return musicOn && soundAllowed();
  }

  function getAudioCtx() {
    if (host && host.getAudioCtx) {
      audioCtx = host.getAudioCtx();
      return audioCtx;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function envGain(ctx, start, peak, attack, hold, release) {
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.setValueAtTime(peak, start + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + hold + release);
    return gain;
  }

  function playPlop() {
    if (!soundAllowed()) return;
    var ctxA = getAudioCtx();
    if (!ctxA) return;
    var t = ctxA.currentTime;
    var pitch = 0.88 + Math.random() * 0.28;
    var osc = ctxA.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(310 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(92 * pitch, t + 0.11);
    var gain = envGain(ctxA, t, 0.16, 0.008, 0.02, 0.1);
    osc.connect(gain);
    gain.connect(ctxA.destination);
    osc.start(t);
    osc.stop(t + 0.14);

    var click = ctxA.createOscillator();
    click.type = "triangle";
    click.frequency.setValueAtTime(180 * pitch, t);
    click.frequency.exponentialRampToValueAtTime(70, t + 0.06);
    var clickGain = envGain(ctxA, t, 0.07, 0.004, 0.01, 0.05);
    click.connect(clickGain);
    clickGain.connect(ctxA.destination);
    click.start(t);
    click.stop(t + 0.08);
  }

  function playCheep(when, pitch) {
    if (!soundAllowed()) return;
    var ctxA = getAudioCtx();
    if (!ctxA) return;
    var t = ctxA.currentTime + (when || 0);
    var osc = ctxA.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.18, t + 0.04);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.92, t + 0.09);
    var gain = envGain(ctxA, t, 0.045, 0.006, 0.02, 0.07);
    var filter = ctxA.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 900;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctxA.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  function playCheepChorus(count) {
    var n = Math.max(4, Math.min(14, count || 6));
    for (var i = 0; i < n; i++) {
      playCheep(0.04 + Math.random() * 0.55, 1680 + Math.random() * 920);
    }
  }

  function playCluck() {
    if (!soundAllowed()) return;
    var ctxA = getAudioCtx();
    if (!ctxA) return;
    var t = ctxA.currentTime;
    function blip(freq, start, dur, gainValue) {
      var osc = ctxA.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, start + dur);
      var gain = envGain(ctxA, start, gainValue, 0.008, 0.02, dur);
      var filter = ctxA.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = freq * 1.4;
      filter.Q.value = 1.1;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctxA.destination);
      osc.start(start);
      osc.stop(start + dur + 0.04);
    }
    blip(420, t, 0.07, 0.05);
    blip(310, t + 0.09, 0.09, 0.045);
  }

  function playNote(freq, when, dur, type, gainValue) {
    var ctxA = getAudioCtx();
    if (!ctxA || !freq) return;
    var osc = ctxA.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    var gain = envGain(ctxA, when, gainValue, 0.01, Math.max(0.02, dur * 0.45), dur * 0.5);
    osc.connect(gain);
    gain.connect(ctxA.destination);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  function stopMusic() {
    musicStarted = false;
    musicNext = 0;
    if (musicTimer) {
      clearTimeout(musicTimer);
      musicTimer = 0;
    }
  }

  function scheduleMusic() {
    if (!active || !musicStarted) return;
    if (!musicAllowed()) {
      musicTimer = setTimeout(scheduleMusic, 180);
      return;
    }
    var ctxA = getAudioCtx();
    if (!ctxA) {
      musicTimer = setTimeout(scheduleMusic, 180);
      return;
    }
    var stepDur = 60 / BPM / 2;
    if (!musicNext) musicNext = ctxA.currentTime + 0.05;
    while (musicNext < ctxA.currentTime + 0.22) {
      var i = musicStep % MELODY.length;
      playNote(MELODY[i], musicNext, stepDur * 0.92, "square", 0.028);
      if (i % 2 === 0) playNote(BASS[i], musicNext, stepDur * 1.7, "triangle", 0.034);
      musicNext += stepDur;
      musicStep += 1;
    }
    musicTimer = setTimeout(scheduleMusic, 80);
  }

  function startMusic() {
    if (musicStarted) return;
    musicStarted = true;
    musicStep = 0;
    musicNext = 0;
    scheduleMusic();
  }

  function formatScore(value) {
    var n = ((value % 1000) + 1000) % 1000;
    var text = String(n);
    while (text.length < 3) text = "0" + text;
    return text;
  }

  function setScore(value) {
    score = value;
    if (scoreEl) scoreEl.textContent = formatScore(score);
  }

  function bumpScore() {
    setScore(score + 1);
  }

  function shortSide() {
    return Math.min(cssW, cssH) || 1;
  }

  function bezelSize() {
    return Math.max(12, Math.round(shortSide() * 0.035));
  }

  function innerRect() {
    var b = bezelSize();
    return {
      x: b,
      y: b,
      w: Math.max(40, cssW - b * 2),
      h: Math.max(40, cssH - b * 2),
      r: Math.max(10, b * 0.85)
    };
  }

  function scoreBox() {
    var inner = innerRect();
    var w = Math.max(78, Math.round(shortSide() * 0.16));
    var h = Math.max(28, Math.round(shortSide() * 0.055));
    var topbar = document.querySelector(".topbar");
    var topY = inner.y + Math.max(8, bezelSize() * 0.28);
    if (topbar) topY = Math.max(topY, topbar.getBoundingClientRect().bottom + 8);
    return {
      x: inner.x + inner.w - w - Math.max(8, bezelSize() * 0.35),
      y: topY,
      w: w,
      h: h
    };
  }

  function placeScore() {
    if (!scoreEl) return;
    var box = scoreBox();
    scoreEl.style.left = box.x + "px";
    scoreEl.style.top = box.y + "px";
    scoreEl.style.width = box.w + "px";
    scoreEl.style.height = box.h + "px";
    scoreEl.style.fontSize = Math.round(box.h * 0.62) + "px";
    scoreEl.style.lineHeight = box.h + "px";
  }

  function henSize() {
    return Math.round(shortSide() * 0.34);
  }

  function chickSize() {
    return Math.round(henSize() * 0.55);
  }

  function eggSize() {
    return Math.round(henSize() * 0.45);
  }

  function playBounds(size) {
    var inner = innerRect();
    var box = scoreBox();
    var pad = size * 0.62;
    var topbar = document.querySelector(".topbar");
    var topLimit = inner.y + pad;
    if (topbar) {
      topLimit = Math.max(topLimit, topbar.getBoundingClientRect().bottom + pad);
    }
    return {
      minX: inner.x + pad,
      maxX: inner.x + inner.w - pad,
      minY: topLimit,
      maxY: inner.y + inner.h - pad,
      score: box
    };
  }

  function avoidScore(x, y, size) {
    var box = scoreBox();
    var pad = size * 0.55;
    if (x + pad > box.x && y - pad < box.y + box.h && y + pad > box.y) {
      y = box.y + box.h + pad;
    }
    return { x: x, y: y };
  }

  function clampActor(actor) {
    var bounds = playBounds(actor.size);
    actor.x = Math.min(bounds.maxX, Math.max(bounds.minX, actor.x));
    actor.y = Math.min(bounds.maxY, Math.max(bounds.minY, actor.y));
    var safe = avoidScore(actor.x, actor.y, actor.size);
    actor.x = safe.x;
    actor.y = Math.min(bounds.maxY, Math.max(bounds.minY, safe.y));
  }

  function pickTarget(actor) {
    var bounds = playBounds(actor.size);
    var x = bounds.minX + Math.random() * Math.max(8, bounds.maxX - bounds.minX);
    var y = bounds.minY + Math.random() * Math.max(8, bounds.maxY - bounds.minY);
    var safe = avoidScore(x, y, actor.size);
    actor.tx = safe.x;
    actor.ty = Math.min(bounds.maxY, Math.max(bounds.minY, safe.y));
    actor.wanderAt = nowMs() + 700 + Math.random() * 1400;
  }

  function makeWalker(kind, x, y) {
    var size = kind === "hen" ? henSize() : chickSize();
    var actor = {
      id: nextId++,
      kind: kind,
      x: x,
      y: y,
      tx: x,
      ty: y,
      vx: 0,
      vy: 0,
      dir: Math.random() < 0.5 ? -1 : 1,
      size: size,
      hop: Math.random() * Math.PI * 2,
      hopSpeed: kind === "hen" ? 7.2 : 10.4,
      speed: kind === "hen" ? 78 : 118,
      wanderAt: 0,
      blinkUntil: 0,
      nextBlink: nowMs() + 800 + Math.random() * 2200,
      leaving: false,
      born: nowMs()
    };
    pickTarget(actor);
    return actor;
  }

  function makeEgg(x, y, chaosEgg) {
    return {
      id: nextId++,
      kind: "egg",
      x: x,
      y: y,
      size: eggSize(),
      born: nowMs(),
      pop: 0,
      wobble: 0,
      crack: 0,
      state: "laid",
      chaos: !!chaosEgg,
      hatchAt: chaosEgg ? nowMs() + 2000 + Math.random() * 1000 : 0,
      tilt: (Math.random() - 0.5) * 0.28
    };
  }

  function actorCount() {
    var n = 0;
    for (var i = 0; i < actors.length; i++) {
      if (!actors[i].leaving) n += 1;
    }
    if (hen && hen.visible && !hen.leaving) n += 1;
    return n;
  }

  function cullOldest() {
    while (actorCount() > MAX_ACTORS) {
      var oldest = null;
      for (var i = 0; i < actors.length; i++) {
        var actor = actors[i];
        if (actor.kind !== "chick" || actor.leaving) continue;
        if (!oldest || actor.born < oldest.born) oldest = actor;
      }
      if (!oldest) break;
      oldest.leaving = true;
      oldest.tx = oldest.x < cssW / 2 ? -oldest.size : cssW + oldest.size;
      oldest.ty = oldest.y;
    }
  }

  function roundRect(c, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + radius, y);
    c.arcTo(x + w, y, x + w, y + h, radius);
    c.arcTo(x + w, y + h, x, y + h, radius);
    c.arcTo(x, y + h, x, y, radius);
    c.arcTo(x, y, x + w, y, radius);
    c.closePath();
  }

  function strokeFill(c, fill) {
    c.fillStyle = fill;
    c.fill();
    c.stroke();
  }

  function drawBird(c, s, blink) {
    c.save();
    c.lineJoin = "round";
    c.lineCap = "round";
    c.strokeStyle = "#111111";
    c.lineWidth = Math.max(3.2, s * 0.045);

    c.fillStyle = "#f0a020";
    c.beginPath();
    c.moveTo(s * 0.40, s * 0.70);
    c.lineTo(s * 0.38, s * 0.90);
    c.moveTo(s * 0.56, s * 0.70);
    c.lineTo(s * 0.58, s * 0.90);
    c.stroke();
    c.beginPath();
    c.moveTo(s * 0.32, s * 0.90);
    c.lineTo(s * 0.44, s * 0.90);
    c.moveTo(s * 0.52, s * 0.90);
    c.lineTo(s * 0.64, s * 0.90);
    c.stroke();

    c.beginPath();
    c.moveTo(s * 0.22, s * 0.46);
    c.quadraticCurveTo(s * 0.04, s * 0.34, s * 0.10, s * 0.52);
    c.quadraticCurveTo(s * 0.02, s * 0.50, s * 0.12, s * 0.62);
    c.quadraticCurveTo(s * 0.06, s * 0.66, s * 0.20, s * 0.60);
    c.closePath();
    strokeFill(c, "#e23b3b");

    c.beginPath();
    c.ellipse(s * 0.50, s * 0.52, s * 0.28, s * 0.26, 0, 0, Math.PI * 2);
    strokeFill(c, "#ffe14a");

    c.beginPath();
    c.moveTo(s * 0.40, s * 0.30);
    c.lineTo(s * 0.36, s * 0.16);
    c.lineTo(s * 0.44, s * 0.26);
    c.lineTo(s * 0.46, s * 0.12);
    c.lineTo(s * 0.52, s * 0.26);
    c.lineTo(s * 0.58, s * 0.14);
    c.lineTo(s * 0.58, s * 0.30);
    c.closePath();
    strokeFill(c, "#e23b3b");

    c.beginPath();
    c.ellipse(s * 0.70, s * 0.50, s * 0.055, s * 0.07, 0.2, 0, Math.PI * 2);
    strokeFill(c, "#e23b3b");

    c.beginPath();
    c.arc(s * 0.60, s * 0.54, s * 0.055, 0, Math.PI * 2);
    strokeFill(c, "#ff9a3c");

    if (blink) {
      c.beginPath();
      c.moveTo(s * 0.545, s * 0.46);
      c.lineTo(s * 0.615, s * 0.46);
      c.stroke();
    } else {
      c.beginPath();
      c.arc(s * 0.58, s * 0.46, s * 0.028, 0, Math.PI * 2);
      c.fillStyle = "#111111";
      c.fill();
    }

    c.beginPath();
    c.moveTo(s * 0.74, s * 0.48);
    c.lineTo(s * 0.88, s * 0.52);
    c.lineTo(s * 0.74, s * 0.56);
    c.closePath();
    strokeFill(c, "#ff9a3c");

    c.restore();
  }

  function drawEggShape(c, s, crack) {
    c.save();
    c.lineJoin = "round";
    c.strokeStyle = "#111111";
    c.lineWidth = Math.max(2.6, s * 0.07);
    c.beginPath();
    c.moveTo(s * 0.50, s * 0.10);
    c.bezierCurveTo(s * 0.78, s * 0.12, s * 0.86, s * 0.42, s * 0.80, s * 0.68);
    c.bezierCurveTo(s * 0.74, s * 0.92, s * 0.28, s * 0.94, s * 0.20, s * 0.66);
    c.bezierCurveTo(s * 0.14, s * 0.40, s * 0.24, s * 0.12, s * 0.50, s * 0.10);
    c.closePath();
    strokeFill(c, "#f4eedc");
    if (crack) {
      c.beginPath();
      c.moveTo(s * 0.34, s * 0.46);
      c.lineTo(s * 0.46, s * 0.54);
      c.lineTo(s * 0.42, s * 0.62);
      c.lineTo(s * 0.56, s * 0.58);
      c.lineTo(s * 0.62, s * 0.68);
      c.stroke();
    }
    c.restore();
  }

  function makeSprite(size, painter) {
    var node = document.createElement("canvas");
    var px = Math.max(32, Math.round(size * dpr));
    node.width = px;
    node.height = px;
    var c = node.getContext("2d");
    c.scale(px / size, px / size);
    painter(c, size);
    return node;
  }

  function rebuildSprites() {
    var hs = henSize();
    var cs = chickSize();
    var es = eggSize();
    sprites = {
      hen: makeSprite(hs, function (c, s) { drawBird(c, s, false); }),
      chick: makeSprite(cs, function (c, s) { drawBird(c, s, false); }),
      chickBlink: makeSprite(cs, function (c, s) { drawBird(c, s, true); }),
      egg: makeSprite(es, function (c, s) { drawEggShape(c, s, false); }),
      eggCrack: makeSprite(es, function (c, s) { drawEggShape(c, s, true); })
    };
    spriteScale = hs;
  }

  function resize() {
    if (!canvas) return;
    var nextW = Math.round(canvas.clientWidth || window.innerWidth || 0);
    var nextH = Math.round(canvas.clientHeight || window.innerHeight || 0);
    if (nextW < 2 || nextH < 2) {
      requestAnimationFrame(resize);
      return;
    }
    dpr = Math.max(1, Math.min(2.5, window.devicePixelRatio || 1));
    cssW = nextW;
    cssH = nextH;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rebuildSprites();
    placeScore();
    if (hen) {
      hen.size = henSize();
      clampActor(hen);
    }
    actors.forEach(function (actor) {
      if (actor.kind === "chick") actor.size = chickSize();
      if (actor.kind === "egg") actor.size = eggSize();
    });
  }

  function spawnHen(fromEdge) {
    var inner = innerRect();
    var size = henSize();
    var x = inner.x + inner.w * 0.42;
    var y = inner.y + inner.h * 0.55;
    hen = makeWalker("hen", x, y);
    hen.visible = true;
    hen.leaving = false;
    hen.returning = !!fromEdge;
    if (fromEdge) {
      hen.x = Math.random() < 0.5 ? inner.x - size * 0.2 : inner.x + inner.w + size * 0.2;
      hen.y = inner.y + inner.h * (0.4 + Math.random() * 0.3);
      hen.tx = x;
      hen.ty = y;
    }
    henReturnAt = 0;
  }

  function resetGame() {
    actors = [];
    hatchBatch = [];
    chaos = false;
    phase = "play";
    phaseAt = nowMs();
    eggsLaid = 0;
    lastTap = 0;
    lastHenLay = 0;
    setScore(0);
    spawnHen(false);
    cluckAt = nowMs() + 2500;
  }

  function laidEggs() {
    return actors.filter(function (actor) { return actor.kind === "egg" && actor.state !== "gone"; });
  }

  function chicks() {
    return actors.filter(function (actor) { return actor.kind === "chick" && !actor.leaving; });
  }

  function layEggAt(x, y, chaosEgg) {
    var egg = makeEgg(
      x + (Math.random() - 0.5) * eggSize() * 0.7,
      y + (Math.random() - 0.5) * eggSize() * 0.45,
      chaosEgg
    );
    actors.push(egg);
    bumpScore();
    playPlop();
    cullOldest();
    return egg;
  }

  function henEggSpot() {
    if (!hen) return { x: cssW / 2, y: cssH / 2 };
    var back = hen.dir >= 0 ? -1 : 1;
    return {
      x: hen.x + back * hen.size * 0.22,
      y: hen.y + hen.size * 0.28
    };
  }

  function layFromTap() {
    if (!active) return;
    if (host && host.isSleeping && host.isSleeping()) return;
    if (host && host.unlockAudio) host.unlockAudio();
    startMusic();
    lastTap = nowMs();
    if (chaos) {
      var flock = chicks();
      if (flock.length) {
        var chick = flock[Math.floor(Math.random() * flock.length)];
        layEggAt(chick.x + (Math.random() - 0.5) * chick.size * 0.3, chick.y + chick.size * 0.22, true);
        return;
      }
    }
    var spot = henEggSpot();
    var egg = layEggAt(spot.x, spot.y, false);
    if (!chaos && phase !== "play") joinHatch(egg);
    else if (!chaos && laidEggs().length >= HATCH_AFTER_EGGS) startHatch();
  }

  function joinHatch(egg) {
    if (!egg || egg.chaos) return;
    if (hatchBatch.indexOf(egg) === -1) hatchBatch.push(egg);
    if (phase === "wobble") {
      egg.state = "wobble";
      egg.wobbleAt = nowMs();
    } else if (phase === "crack") {
      egg.state = "crack";
      egg.crackAt = nowMs();
    }
  }

  function startHatch() {
    if (phase !== "play" || chaos) return;
    hatchBatch = laidEggs().filter(function (egg) { return !egg.chaos; });
    if (!hatchBatch.length) return;
    phase = "leave";
    phaseAt = nowMs();
    if (hen) {
      hen.leaving = true;
      hen.tx = hen.x < cssW / 2 ? -hen.size : cssW + hen.size;
      hen.ty = hen.y;
    }
  }

  function finishHatch(batch) {
    var born = 0;
    batch.forEach(function (egg) {
      egg.state = "gone";
      var chick = makeWalker("chick", egg.x, egg.y);
      actors.push(chick);
      born += 1;
    });
    actors = actors.filter(function (actor) { return actor.state !== "gone"; });
    if (born) playCheepChorus(born + 2);
    cullOldest();
  }

  function updateWalker(actor, dt) {
    if (actor.kind === "chick" && nowMs() > actor.nextBlink) {
      actor.blinkUntil = nowMs() + 120;
      actor.nextBlink = nowMs() + 1400 + Math.random() * 2600;
    }
    if (!actor.leaving && nowMs() > actor.wanderAt) pickTarget(actor);
    var dx = actor.tx - actor.x;
    var dy = actor.ty - actor.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1;
    var speed = actor.leaving ? actor.speed * 1.35 : actor.speed;
    var steer = Math.min(1, (speed * dt) / dist);
    actor.vx += ((dx / dist) * speed - actor.vx) * Math.min(1, dt * 4.2);
    actor.vy += ((dy / dist) * speed * 0.72 - actor.vy) * Math.min(1, dt * 4.2);
    actor.x += actor.vx * dt;
    actor.y += actor.vy * dt;
    actor.hop += actor.hopSpeed * dt;
    if (Math.abs(actor.vx) > 8) actor.dir = actor.vx >= 0 ? 1 : -1;
    if (!actor.leaving && !actor.returning) clampActor(actor);
    if (actor.returning && dist < actor.size * 0.4) actor.returning = false;
    if (actor.leaving && (actor.x < -actor.size || actor.x > cssW + actor.size)) {
      actor.gone = true;
    }
    return steer;
  }

  function updateEggs(dt, t) {
    actors.forEach(function (egg) {
      if (egg.kind !== "egg") return;
      egg.pop = Math.min(1, (t - egg.born) / 180);
      if (!egg.chaos) {
        if (egg.state === "wobble") egg.wobble = Math.min(1, (t - (egg.wobbleAt || t)) / 420);
        if (egg.state === "crack") egg.crack = Math.min(1, (t - (egg.crackAt || t)) / 280);
        return;
      }
      if (egg.state === "laid" && t >= egg.hatchAt) {
        egg.state = "wobble";
        egg.wobbleAt = t;
      }
      if (egg.state === "wobble") {
        egg.wobble = Math.min(1, (t - (egg.wobbleAt || t)) / 420);
        if (egg.wobble >= 1) {
          egg.state = "crack";
          egg.crackAt = t;
        }
      }
      if (egg.state === "crack") {
        egg.crack = Math.min(1, (t - (egg.crackAt || t)) / 280);
        if (egg.crack >= 1) {
          egg.state = "gone";
          var chick = makeWalker("chick", egg.x, egg.y);
          actors.push(chick);
          playCheep(0, 1800 + Math.random() * 700);
          chaos = true;
        }
      }
    });
    actors = actors.filter(function (actor) { return actor.state !== "gone" && !actor.gone; });
  }

  function maybeIdleHatch(t) {
    if (chaos || phase !== "play") return;
    var eggs = laidEggs().filter(function (egg) { return !egg.chaos; });
    if (eggs.length >= IDLE_MIN_EGGS && lastTap && t - lastTap >= IDLE_HATCH_MS) startHatch();
  }

  function updatePhase(t) {
    if (phase === "leave") {
      if (!hen || hen.gone || t - phaseAt > 1400) {
        if (hen) hen.visible = false;
        phase = "sit";
        phaseAt = t;
      }
    } else if (phase === "sit" && t - phaseAt >= 1000) {
      hatchBatch.forEach(function (egg) {
        egg.state = "wobble";
        egg.wobbleAt = t;
      });
      phase = "wobble";
      phaseAt = t;
    } else if (phase === "wobble" && t - phaseAt >= 700) {
      hatchBatch.forEach(function (egg) {
        egg.state = "crack";
        egg.crackAt = t;
      });
      phase = "crack";
      phaseAt = t;
    } else if (phase === "crack" && t - phaseAt >= 420) {
      finishHatch(hatchBatch);
      hatchBatch = [];
      chaos = true;
      phase = "play";
      phaseAt = t;
      henReturnAt = t + HEN_RETURN_MS;
    }

    if (chaos && (!hen || !hen.visible) && henReturnAt && t >= henReturnAt) {
      spawnHen(true);
    }
    if (chaos && hen && hen.visible && !hen.leaving && t - lastHenLay > 4200) {
      var spot = henEggSpot();
      layEggAt(spot.x, spot.y, true);
      lastHenLay = t;
    }
  }

  function update(dt, t) {
    if (hen && hen.visible) updateWalker(hen, dt);
    actors.forEach(function (actor) {
      if (actor.kind === "chick") updateWalker(actor, dt);
    });
    actors = actors.filter(function (actor) { return !actor.gone; });
    updateEggs(dt, t);
    maybeIdleHatch(t);
    updatePhase(t);
    if (hen && hen.visible && t > cluckAt) {
      playCluck();
      cluckAt = t + 5000 + Math.random() * 6000;
    }
    cullOldest();
  }

  function hopOffset(actor) {
    return Math.abs(Math.sin(actor.hop)) * actor.size * (actor.kind === "hen" ? 0.08 : 0.11);
  }

  function drawSprite(sprite, x, y, size, dir, rot, scale) {
    if (!sprite) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale((dir < 0 ? -1 : 1) * (scale || 1), scale || 1);
    ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  function drawBezel() {
    var inner = innerRect();
    ctx.fillStyle = BEZEL;
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.fillStyle = BEZEL_DARK;
    ctx.fillRect(0, 0, cssW, 3);
    roundRect(ctx, inner.x, inner.y, inner.w, inner.h, inner.r);
    ctx.fillStyle = BLUE;
    ctx.fill();
    ctx.save();
    roundRect(ctx, inner.x, inner.y, inner.w, inner.h, inner.r);
    ctx.clip();
    var shadow = ctx.createLinearGradient(inner.x, inner.y, inner.x, inner.y + 28);
    shadow.addColorStop(0, "rgba(0,0,0,0.22)");
    shadow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = shadow;
    ctx.fillRect(inner.x, inner.y, inner.w, 28);
    var side = ctx.createLinearGradient(inner.x, inner.y, inner.x + 22, inner.y);
    side.addColorStop(0, "rgba(0,0,0,0.16)");
    side.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = side;
    ctx.fillRect(inner.x, inner.y, 22, inner.h);
    ctx.restore();
    roundRect(ctx, inner.x, inner.y, inner.w, inner.h, inner.r);
    ctx.strokeStyle = "rgba(40,44,50,0.45)";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function draw() {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBezel();
    var inner = innerRect();
    ctx.save();
    roundRect(ctx, inner.x, inner.y, inner.w, inner.h, inner.r);
    ctx.clip();

    var drawList = actors.slice();
    if (hen && hen.visible) drawList.push(hen);
    drawList.sort(function (a, b) { return a.y - b.y; });
    var t = nowMs();
    drawList.forEach(function (actor) {
      if (actor.kind === "egg") {
        var scale = 0.2 + 0.8 * (1 - Math.pow(1 - actor.pop, 3));
        var rot = actor.tilt;
        if (actor.state === "wobble") rot += Math.sin(t / 40) * 0.28 * actor.wobble;
        if (actor.state === "crack") rot += Math.sin(t / 28) * 0.12;
        var sprite = actor.state === "crack" || actor.crack > 0 ? sprites.eggCrack : sprites.egg;
        drawSprite(sprite, actor.x, actor.y, actor.size, 1, rot, scale);
        return;
      }
      var bob = hopOffset(actor);
      var blink = actor.kind === "chick" && t < actor.blinkUntil;
      var spriteBird = actor.kind === "hen" ? sprites.hen : (blink ? sprites.chickBlink : sprites.chick);
      drawSprite(spriteBird, actor.x, actor.y - bob, actor.size, actor.dir, 0, 1);
    });
    ctx.restore();
  }

  var lastFrame = 0;
  function loop(stamp) {
    if (!active) return;
    raf = requestAnimationFrame(loop);
    if (!lastFrame) lastFrame = stamp;
    var dt = Math.min(0.05, (stamp - lastFrame) / 1000);
    lastFrame = stamp;
    if (!fpsStamp) fpsStamp = stamp;
    fpsFrames += 1;
    if (stamp - fpsStamp >= 500) {
      fps = Math.round((fpsFrames * 1000) / (stamp - fpsStamp));
      fpsFrames = 0;
      fpsStamp = stamp;
    }
    if (spriteScale !== henSize()) rebuildSprites();
    update(dt, stamp);
    draw();
  }

  function startLoop() {
    if (raf) cancelAnimationFrame(raf);
    lastFrame = 0;
    raf = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function onPointerDown(event) {
    if (!active) return;
    if (event.button != null && event.button !== 0) return;
    event.preventDefault();
    layFromTap();
  }

  function onKeyDown(event) {
    if (!active) return;
    if (event.repeat) return;
    var panel = document.getElementById("parentPanel");
    if (panel && !panel.hidden) return;
    if (event.key === "Tab") return;
    event.preventDefault();
    layFromTap();
  }

  function showUi() {
    if (scene) scene.classList.add("is-hen");
    document.body.classList.add("is-hen");
    if (canvas) canvas.hidden = false;
    if (scoreEl) scoreEl.hidden = false;
  }

  function hideUi() {
    if (scene) scene.classList.remove("is-hen");
    document.body.classList.remove("is-hen");
    if (canvas) canvas.hidden = true;
    if (scoreEl) scoreEl.hidden = true;
  }

  function enter() {
    if (!canvas) return;
    active = true;
    showUi();
    resize();
    if (!hen) resetGame();
    startLoop();
  }

  function leave() {
    if (!active) {
      hideUi();
      return;
    }
    active = false;
    stopLoop();
    stopMusic();
    hideUi();
  }

  function applySettings() {
    if (host && host.musicOn) musicOn = host.musicOn() !== false;
    if (!musicAllowed()) {
      musicNext = 0;
    }
  }

  function onSleep(sleeping) {
    if (sleeping) stopMusic();
  }

  function init(options) {
    host = options || {};
    canvas = options.canvas;
    scoreEl = options.score;
    scene = options.scene;
    if (!canvas) return;
    canvas.hidden = true;
    if (scoreEl) scoreEl.hidden = true;
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", function () {
      if (active) resize();
    });
    applySettings();
  }

  window.TaptitaptapHen = {
    init: init,
    enter: enter,
    leave: leave,
    reset: resetGame,
    resize: resize,
    isActive: function () { return active; },
    applySettings: applySettings,
    onSleep: onSleep,
    onSound: applySettings,
    score: function () { return score; },
    scoreText: function () { return formatScore(score); },
    eggCount: function () { return laidEggs().length; },
    chickCount: function () { return chicks().length; },
    fps: function () { return fps; },
    phase: function () { return phase; },
    chaos: function () { return chaos; },
    lay: layFromTap,
    snapshot: function () {
      return {
        score: score,
        scoreText: formatScore(score),
        eggs: laidEggs().length,
        chicks: chicks().length,
        actors: actors.length,
        phase: phase,
        chaos: chaos,
        henVisible: !!(hen && hen.visible),
        henX: hen ? hen.x : 0,
        henY: hen ? hen.y : 0,
        henSize: henSize(),
        chickSize: chickSize(),
        eggSize: eggSize(),
        fps: fps
      };
    }
  };
})();
