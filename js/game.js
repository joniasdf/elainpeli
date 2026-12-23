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

  var soundOn = true;
  var audioUnlocked = false;
  var audioCtx = null;
  var currentAudio = null;
  var currentThemeId = "farm";
  var themeCache = {};
  var players = {};
  var objects = [];
  var drags = {};
  var DRAG_THRESHOLD = 12;
  var extinguishTimers = [];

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

  function setSoundButton() {
    soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false");
    soundBtn.setAttribute("aria-label", soundOn ? "Sound on" : "Sound off");
    soundBtn.setAttribute("title", soundOn ? "Sound on" : "Sound off");
    soundBtn.classList.toggle("is-muted", !soundOn);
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
    if (!soundOn) return;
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
    if (!soundOn) return;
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

  function playKissSound() {
    tone(880, 0.12, "sine", 0.08, 1320);
    setTimeout(function () { tone(660, 0.22, "triangle", 0.06, 990); }, 90);
    setTimeout(function () { tone(990, 0.28, "sine", 0.05, 1320); }, 180);
  }

  function playPopSound() {
    tone(420, 0.12, "sine", 0.08, 180);
  }

  function playSound(id) {
    if (!soundOn) return;
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    }
    var audio = new Audio("assets/audio/" + id + ".mp3");
    audio.preload = "auto";
    currentAudio = audio;
    var playPromise = audio.play();
    if (playPromise && playPromise.catch) playPromise.catch(function () {});
  }

  function playArea() {
    var width = window.innerWidth;
    var height = window.innerHeight;
    var topbar = document.querySelector(".topbar");
    var note = document.querySelector(".parent-note");
    var topLimit = (topbar ? topbar.getBoundingClientRect().bottom : 64) + 8;
    var bottomLimit = height - 10;
    if (note) {
      var noteTop = note.getBoundingClientRect().top;
      if (noteTop > 0) bottomLimit = Math.min(bottomLimit, noteTop - 4);
    }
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
    return true;
  }

  function layoutWhenReady() {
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

  function spawnFx(className, x, y, extra) {
    var node = document.createElement("span");
    node.className = className;
    node.style.left = x + "px";
    node.style.top = y + "px";
    if (extra) extra(node);
    fx.appendChild(node);
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 1300);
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
      if (!other || other === truck || other.eaten || !other.burning) return;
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
    addFire(a);
    addFire(b);
  }

  function sprayWater(truck, targets) {
    playWaterSound();
    playAnim(truck);
    truck.el.classList.add("is-busy");
    if (targets[0] && overlap(truck, targets[0], 0.95)) standBeside(truck, targets[0]);
    targets.forEach(function (target) {
      setFacing(truck, target.x >= truck.x ? "right" : "left");
      if (target.fireEl) target.fireEl.classList.add("is-out");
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
      });
      truck.el.classList.remove("is-busy");
    }, 1500);
    extinguishTimers.push(timer);
  }

  function eatDinosaur(eater, prey) {
    playNomSound();
    playAnim(eater);
    standBeside(eater, prey);
    eater.el.classList.add("is-busy", "is-chomp");
    setFacing(eater, prey.x >= eater.x ? "right" : "left");
    burstStars(prey.x, prey.y);
    prey.el.classList.add("is-eaten-pop");
    prey.eaten = true;
    setTimeout(function () {
      prey.el.classList.add("is-eaten");
      prey.el.classList.remove("is-eaten-pop");
      eater.el.classList.remove("is-chomp");
      eater.el.classList.add("is-plump");
    }, 420);
    setTimeout(function () {
      eater.el.classList.remove("is-busy", "is-plump");
    }, 980);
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
        if (truck && player.burning && overlap(player, truck, 1.15)) {
          sprayWater(truck, nearbyBurning(truck).length ? nearbyBurning(truck) : [player]);
          return true;
        }
      }
      var other = findDropTarget(player);
      if (!other) return false;
      if (player.obj.id === "firetruck" && other.burning) {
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
    playSound(player.obj.id);
    playAnim(player);
    tapSparkles(player.x, player.y);
  }

  function addObject(obj, index) {
    var spec = SPRITES[obj.id];
    if (!spec) return null;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "animal";
    btn.setAttribute("aria-label", obj.name);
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
      if (player.eaten) return;
      event.preventDefault();
      unlockAudio();
      try { btn.setPointerCapture(event.pointerId); } catch (err) {}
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

  function clearEffects() {
    fx.innerHTML = "";
    extinguishTimers.forEach(function (timer) { clearTimeout(timer); });
    extinguishTimers = [];
  }

  function resetThemeState() {
    objects.forEach(function (obj) {
      var player = players[obj.id];
      if (!player) return;
      stopAnim(player);
      clearFire(player);
      player.eaten = false;
      player.moved = false;
      player.dragging = false;
      player.el.classList.remove("is-eaten", "is-eaten-pop", "is-dragging", "is-busy", "is-crash", "is-chomp", "is-plump", "is-hug", "is-drop");
      setFacing(player, obj.face === "left" ? "left" : "right");
    });
    clearEffects();
    drags = {};
    layoutWhenReady();
  }

  function showTheme(id) {
    var theme = themeById(id);
    currentThemeId = theme.id;
    bgLand.src = theme.bgLand;
    bgPort.src = theme.bgPort;
    yard.innerHTML = "";
    players = ensureTheme(theme);
    objects = theme.objects;
    objects.forEach(function (obj) {
      if (players[obj.id]) yard.appendChild(players[obj.id].el);
    });
    var buttons = themeBar.querySelectorAll(".theme-btn");
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].getAttribute("data-theme") === theme.id;
      buttons[i].classList.toggle("is-active", active);
      buttons[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
    resetThemeState();
  }

  function buildThemeBar() {
    THEMES.forEach(function (theme) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-btn";
      btn.setAttribute("data-theme", theme.id);
      btn.setAttribute("aria-label", theme.title);
      btn.setAttribute("title", theme.title);
      btn.setAttribute("aria-pressed", "false");
      var img = document.createElement("img");
      img.src = "assets/img/" + theme.preview + ".png";
      img.alt = "";
      img.draggable = false;
      btn.appendChild(img);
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
    if (event.target !== yard && event.target !== fx) return;
    tapSparkles(event.clientX, event.clientY);
  }

  function isAndroidWebView() {
    var ua = navigator.userAgent || "";
    return /; wv\)/.test(ua) || /file:\/\/\/android_asset\//.test(location.href);
  }

  buildThemeBar();
  setSoundButton();
  showTheme("farm");

  soundBtn.addEventListener("click", function () {
    unlockAudio();
    soundOn = !soundOn;
    if (!soundOn && currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    }
    try { localStorage.setItem("taptitaptap-sound", soundOn ? "on" : "off"); } catch (err) {}
    setSoundButton();
  });

  resetBtn.addEventListener("click", function () {
    unlockAudio();
    resetThemeState();
  });

  var canFull = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  if (!canFull || isAndroidWebView()) fullBtn.hidden = true;
  fullBtn.addEventListener("click", function () {
    var root = document.documentElement;
    var active = document.fullscreenElement || document.webkitFullscreenElement;
    if (active) {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } else if (root.requestFullscreen) root.requestFullscreen();
    else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
  });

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
    if (Object.keys(drags).length || event.touches.length > 1) event.preventDefault();
  }, { passive: false });

  window.Taptitaptap = {
    theme: function () { return currentThemeId; },
    switchTheme: showTheme,
    reset: resetThemeState,
    player: function (id) { return players[id]; },
    dropOnto: function (fromId, toId) {
      var from = players[fromId];
      var to = players[toId];
      if (!from || !to) return false;
      from.moved = true;
      applyPosition(from, to.x + Math.max(8, to.size * 0.12), to.y, from.size);
      return handleDropInteraction(from);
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
          moved: player.moved
        };
      });
    }
  };
})();
