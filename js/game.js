(function () {
  "use strict";

  // Sprite sheets are silent. Animal sounds come only from the mp3 files below.
  // Video files are not used at runtime, so their audio can never play.
  var ANIMALS = [
    { id: "cow", name: "Lehmä", call: "Muu!", land: [12, 50], port: [18, 40] },
    { id: "horse", name: "Hevonen", call: "Ihahaa!", land: [30, 47], port: [50, 38] },
    { id: "sheep", name: "Lammas", call: "Bää!", land: [48, 50], port: [82, 40] },
    { id: "pig", name: "Possu", call: "Röh!", land: [64, 47], port: [18, 60] },
    { id: "duck", name: "Ankka", call: "Kvak!", land: [80, 54], port: [50, 78] },
    { id: "rooster", name: "Kukko", call: "Kukkokiekuu!", land: [13, 84], port: [50, 58] },
    { id: "dog", name: "Koira", call: "Vuh!", land: [32, 84], port: [82, 60] },
    { id: "cat", name: "Kissa", call: "Miau!", land: [51, 84], port: [18, 80] },
    { id: "frog", name: "Sammakko", call: "Kurr!", land: [91, 86], port: [82, 80] }
  ];

  var SPRITES = window.ELAIN_SPRITES || {};

  var yard = document.getElementById("yard");
  var soundBtn = document.getElementById("soundBtn");
  var fullBtn = document.getElementById("fullBtn");
  var soundOn = true;
  var audioUnlocked = false;
  var currentAudio = null;
  var players = {};
  var drag = null;
  var DRAG_THRESHOLD = 12;

  try {
    var saved = localStorage.getItem("elainpiha-sound");
    if (saved === "off") soundOn = false;
  } catch (err) {}

  function setSoundButton() {
    soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false");
    soundBtn.setAttribute("aria-label", soundOn ? "Äänet päällä" : "Äänet pois");
    soundBtn.textContent = soundOn ? "Äänet päällä" : "Äänet pois";
  }

  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      var ctx = new Ctx();
      if (ctx.state === "suspended") ctx.resume();
      var buffer = ctx.createBuffer(1, 1, 22050);
      var src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
    }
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

    function place(animal, currentSize) {
      var pos = portrait ? animal.port : animal.land;
      var half = currentSize / 2;
      var x = Math.min(width - half - 6, Math.max(half + 6, pos[0] / 100 * width));
      var y = Math.min(area.bottomLimit - half, Math.max(area.topLimit + half, pos[1] / 100 * height));
      return { x: x, y: y, half: half };
    }

    function fits(currentSize) {
      var spots = ANIMALS.map(function (animal) { return place(animal, currentSize); });
      for (var i = 0; i < spots.length; i++) {
        var a = spots[i];
        if (a.y - a.half < area.topLimit - 1 || a.y + a.half > area.bottomLimit + 1) return false;
        if (a.x - a.half < 2 || a.x + a.half > width - 2) return false;
        for (var j = i + 1; j < spots.length; j++) {
          var b = spots[j];
          var separateX = Math.abs(a.x - b.x) >= currentSize + gap;
          var separateY = Math.abs(a.y - b.y) >= currentSize + gap;
          if (!separateX && !separateY) return false;
        }
      }
      return true;
    }

    while (size > 72 && !fits(size)) size -= 2;

    ANIMALS.forEach(function (animal) {
      var player = players[animal.id];
      if (!player) return;
      if (player.moved) {
        applyPosition(player, player.nx * width, player.ny * height, size);
      } else {
        var spot = place(animal, size);
        applyPosition(player, spot.x, spot.y, size);
      }
      player.size = size;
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

  function showBubble(player, animal) {
    var bubble = player.bubble;
    bubble.textContent = animal.name + "  " + animal.call;
    bubble.style.left = "50%";
    bubble.classList.remove("show");
    void bubble.offsetWidth;
    var rect = player.el.getBoundingClientRect();
    var width = bubble.offsetWidth;
    var center = rect.left + rect.width / 2;
    var minCenter = width / 2 + 8;
    var maxCenter = window.innerWidth - width / 2 - 8;
    var clamped = Math.min(maxCenter, Math.max(minCenter, center));
    bubble.style.left = (clamped - rect.left) + "px";
    bubble.classList.add("show");
  }

  function onAnimal(animal) {
    unlockAudio();
    var player = players[animal.id];
    if (!player) return;
    playSound(animal.id);
    playAnim(player);
    showBubble(player, animal);
  }

  function addAnimal(animal, index) {
    var spec = SPRITES[animal.id];
    if (!spec) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "animal";
    btn.setAttribute("aria-label", animal.name);
    btn.style.setProperty("--delay", (index * 0.18).toFixed(2) + "s");

    var bob = document.createElement("span");
    bob.className = "idle-bob";

    var shadow = document.createElement("span");
    shadow.className = "shadow";

    var img = document.createElement("img");
    img.src = "assets/img/" + animal.id + ".png";
    img.alt = "";
    img.draggable = false;

    var canvas = document.createElement("canvas");
    canvas.width = spec.size;
    canvas.height = spec.size;

    var bubble = document.createElement("span");
    bubble.className = "bubble";

    bob.appendChild(shadow);
    bob.appendChild(img);
    bob.appendChild(canvas);
    btn.appendChild(bob);
    btn.appendChild(bubble);
    yard.appendChild(btn);

    var player = {
      el: btn,
      canvas: canvas,
      ctx: canvas.getContext("2d"),
      bubble: bubble,
      spec: spec,
      sheet: new Image(),
      sheetReady: false,
      playing: false,
      raf: 0,
      moved: false,
      x: 0,
      y: 0,
      nx: 0.5,
      ny: 0.5,
      size: 120
    };
    player.sheet.onload = function () { player.sheetReady = true; };
    player.sheet.src = "assets/anim/" + animal.id + ".webp";
    players[animal.id] = player;

    btn.addEventListener("pointerdown", function (event) {
      if (event.button != null && event.button !== 0) return;
      event.preventDefault();
      unlockAudio();
      try { btn.setPointerCapture(event.pointerId); } catch (err) {}
      drag = {
        animal: animal,
        player: player,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: player.x,
        originY: player.y,
        dragging: false
      };
    });
  }

  function onPointerMove(event) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.preventDefault();
    var dx = event.clientX - drag.startX;
    var dy = event.clientY - drag.startY;
    if (!drag.dragging) {
      if ((dx * dx + dy * dy) < DRAG_THRESHOLD * DRAG_THRESHOLD) return;
      drag.dragging = true;
      drag.player.moved = true;
      drag.player.el.classList.add("is-dragging");
    }
    applyPosition(drag.player, drag.originX + dx, drag.originY + dy, drag.player.size || 120);
  }

  function onPointerUp(event) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    var current = drag;
    current.player.el.classList.remove("is-dragging");
    drag = null;
    if (!current.dragging) onAnimal(current.animal);
  }

  function onPointerCancel(event) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    drag.player.el.classList.remove("is-dragging");
    drag = null;
  }

  ANIMALS.forEach(addAnimal);
  setSoundButton();
  layoutWhenReady();

  soundBtn.addEventListener("click", function () {
    unlockAudio();
    soundOn = !soundOn;
    if (!soundOn && currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    }
    try { localStorage.setItem("elainpiha-sound", soundOn ? "on" : "off"); } catch (err) {}
    setSoundButton();
  });

  var canFull = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  if (!canFull) fullBtn.hidden = true;
  fullBtn.addEventListener("click", function () {
    var root = document.documentElement;
    var active = document.fullscreenElement || document.webkitFullscreenElement;
    if (active) {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } else if (root.requestFullscreen) root.requestFullscreen();
    else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
  });

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerCancel);
  window.addEventListener("resize", layoutWhenReady);
  window.addEventListener("orientationchange", layoutWhenReady);
  window.addEventListener("load", layoutWhenReady);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", layoutWhenReady);
  }

  document.addEventListener("gesturestart", function (event) { event.preventDefault(); });
  document.addEventListener("dblclick", function (event) { event.preventDefault(); });
  document.addEventListener("touchmove", function (event) {
    if (drag || event.touches.length > 1) event.preventDefault();
  }, { passive: false });
})();
