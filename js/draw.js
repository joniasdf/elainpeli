(function () {
  "use strict";

  var WHITE_COLORS = [
    { id: "ink", label: "Black", color: "#1b1b1b" },
    { id: "red", label: "Red", color: "#e23b3b" },
    { id: "orange", label: "Orange", color: "#ff8a1a" },
    { id: "yellow", label: "Yellow", color: "#f0b400" },
    { id: "green", label: "Green", color: "#22b34a" },
    { id: "blue", label: "Blue", color: "#2b7de9" },
    { id: "purple", label: "Purple", color: "#8b4dff" },
    { id: "pink", label: "Pink", color: "#ff4fa3" }
  ];

  var BLACK_COLORS = [
    { id: "chalk", label: "White", color: "#f4f7ff" },
    { id: "pink", label: "Pink", color: "#ff5ad5" },
    { id: "orange", label: "Orange", color: "#ff9a3c" },
    { id: "yellow", label: "Yellow", color: "#ffe14a" },
    { id: "green", label: "Green", color: "#5dff8a" },
    { id: "cyan", label: "Cyan", color: "#4de8ff" },
    { id: "blue", label: "Blue", color: "#6aa8ff" },
    { id: "purple", label: "Purple", color: "#c084ff" }
  ];

  var STROKE_WIDTH = 16;
  var AUTO_STROKE_WIDTH = 24;
  var TAP_SLOP = 6;
  var PING_GAP_MS = 170;
  var AUTO_WHITE = ["#e23b3b", "#ff8a1a", "#f0b400", "#22b34a", "#2b7de9", "#8b4dff", "#ff4fa3"];
  var AUTO_BLACK = ["#ff5ad5", "#ff9a3c", "#ffe14a", "#5dff8a", "#4de8ff", "#6aa8ff", "#c084ff"];

  var canvas = null;
  var palette = null;
  var scene = null;
  var fx = null;
  var unlockAudio = function () {};
  var soundOn = function () { return true; };
  var paletteVisible = function () { return false; };
  var ctx = null;
  var audioCtx = null;

  var active = false;
  var boardId = null;
  var selected = "red";
  var autoIndex = 0;
  var rainbowHue = 8;
  var strokes = {};
  var lastPing = 0;
  var cssW = 0;
  var cssH = 0;
  var dpr = 1;
  var saved = {
    "draw-white": null,
    "draw-black": null
  };

  function isDrawId(id) {
    return id === "draw-white" || id === "draw-black";
  }

  function isBlack() {
    return boardId === "draw-black";
  }

  function boardFill() {
    return isBlack() ? "#101218" : "#FFFFFF";
  }

  function colorsForBoard() {
    return isBlack() ? BLACK_COLORS : WHITE_COLORS;
  }

  function getAudioCtx() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function tone(freq, duration, type, gainValue, slideTo) {
    if (!soundOn()) return;
    var audio = getAudioCtx();
    if (!audio) return;
    var osc = audio.createOscillator();
    var gain = audio.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), audio.currentTime + duration);
    gain.gain.setValueAtTime(gainValue || 0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + duration);
  }

  function noiseBurst(duration, gainValue, filterFreq) {
    if (!soundOn()) return;
    var audio = getAudioCtx();
    if (!audio) return;
    var length = Math.floor(audio.sampleRate * duration);
    var buffer = audio.createBuffer(1, length, audio.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    var src = audio.createBufferSource();
    src.buffer = buffer;
    var filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq || 1200;
    var gain = audio.createGain();
    gain.gain.setValueAtTime(gainValue || 0.1, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start();
  }

  function playSwatchPop() {
    tone(640, 0.08, "sine", 0.07, 920);
  }

  function playStrokePing() {
    var now = Date.now();
    if (now - lastPing < PING_GAP_MS) return;
    lastPing = now;
    tone(784, 0.11, "triangle", 0.045, 1046);
    tone(1174, 0.09, "sine", 0.028);
  }

  function playClearSwoosh() {
    noiseBurst(0.26, 0.09, 1500);
    tone(540, 0.2, "sine", 0.05, 170);
  }

  function spawnSparkle(x, y, color) {
    if (!fx) return;
    var node = document.createElement("span");
    node.className = "sparkle";
    node.style.left = x + "px";
    node.style.top = y + "px";
    if (color) node.style.background = color;
    fx.appendChild(node);
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 800);
  }

  function poofClear() {
    var width = window.innerWidth;
    var height = window.innerHeight;
    for (var i = 0; i < 18; i++) {
      spawnSparkle(
        width * (0.18 + Math.random() * 0.64),
        height * (0.22 + Math.random() * 0.56),
        ["#fff7b0", "#ffd36a", "#ff9ad5", "#8ee7ff", "#c8ff8a", "#ffffff"][i % 6]
      );
    }
  }

  function applyContext() {
    ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }

  function paintFill() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = boardFill();
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    applyContext();
  }

  function snapshotCanvas() {
    if (!canvas || !canvas.width || !canvas.height) return null;
    var snap = document.createElement("canvas");
    snap.width = canvas.width;
    snap.height = canvas.height;
    snap.getContext("2d").drawImage(canvas, 0, 0);
    return {
      canvas: snap,
      cssW: cssW,
      cssH: cssH
    };
  }

  function drawSaved(entry) {
    paintFill();
    if (!entry || !entry.canvas || !entry.cssW || !entry.cssH) return;
    var scale = Math.min(cssW / entry.cssW, cssH / entry.cssH);
    var dw = entry.cssW * scale;
    var dh = entry.cssH * scale;
    var dx = (cssW - dw) / 2;
    var dy = (cssH - dh) / 2;
    ctx.drawImage(entry.canvas, 0, 0, entry.canvas.width, entry.canvas.height, dx, dy, dw, dh);
  }

  function persistActive() {
    if (!active || !boardId) return;
    saved[boardId] = snapshotCanvas();
  }

  function resizeCanvas(restoreFrom) {
    if (!canvas) return;
    var nextW = Math.round(canvas.clientWidth || 0);
    var nextH = Math.round(canvas.clientHeight || 0);
    if (nextW < 2 || nextH < 2) {
      requestAnimationFrame(function () {
        if (active) resizeCanvas(restoreFrom || saved[boardId]);
      });
      return;
    }
    var nextDpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    var nextPixelW = Math.round(nextW * nextDpr);
    var nextPixelH = Math.round(nextH * nextDpr);
    dpr = nextDpr;
    cssW = nextW;
    cssH = nextH;
    if (canvas.width !== nextPixelW || canvas.height !== nextPixelH) {
      canvas.width = nextPixelW;
      canvas.height = nextPixelH;
    }
    applyContext();
    drawSaved(restoreFrom || null);
  }

  function canvasPoint(event) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  function autoMode() {
    return !paletteVisible();
  }

  function strokeWidth() {
    return autoMode() ? AUTO_STROKE_WIDTH : STROKE_WIDTH;
  }

  function nextAutoColor() {
    var list = isBlack() ? AUTO_BLACK : AUTO_WHITE;
    var color = list[autoIndex % list.length];
    autoIndex += 1;
    return color;
  }

  function currentColor(stroke, advance) {
    if (stroke && stroke.color) return stroke.color;
    if (autoMode()) return nextAutoColor();
    if (selected !== "rainbow") {
      var list = colorsForBoard();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === selected) return list[i].color;
      }
      return list[0].color;
    }
    if (advance && stroke) {
      stroke.hue = (stroke.hue + advance) % 360;
    }
    var hue = stroke ? stroke.hue : rainbowHue;
    var light = isBlack() ? 64 : 46;
    return "hsl(" + hue + ", 92%, " + light + "%)";
  }

  function paintDot(x, y, color) {
    ctx.save();
    ctx.fillStyle = color;
    if (isBlack()) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
    }
    ctx.beginPath();
    ctx.arc(x, y, strokeWidth() / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function paintCurve(from, control, to, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (isBlack()) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
    }
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(control.x, control.y, to.x, to.y);
    ctx.stroke();
    ctx.restore();
  }

  function markPalette() {
    if (!palette) return;
    var buttons = palette.querySelectorAll(".draw-swatch");
    for (var i = 0; i < buttons.length; i++) {
      var activeSwatch = buttons[i].getAttribute("data-color") === selected;
      buttons[i].classList.toggle("is-active", activeSwatch);
      buttons[i].setAttribute("aria-pressed", activeSwatch ? "true" : "false");
    }
  }

  function buildPalette() {
    if (!palette) return;
    palette.innerHTML = "";
    palette.classList.toggle("is-dark", isBlack());
    colorsForBoard().forEach(function (swatch) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "draw-swatch";
      btn.setAttribute("data-color", swatch.id);
      var swatchLabel = window.TaptitaptapI18n && window.TaptitaptapI18n.colorLabel ? window.TaptitaptapI18n.colorLabel(swatch.id) : swatch.label;
      btn.setAttribute("aria-label", swatchLabel);
      btn.setAttribute("title", swatchLabel);
      btn.setAttribute("aria-pressed", "false");
      btn.style.setProperty("--swatch", swatch.color);
      btn.addEventListener("click", function () {
        unlockAudio();
        selected = swatch.id;
        markPalette();
        playSwatchPop();
      });
      palette.appendChild(btn);
    });
    var rainbow = document.createElement("button");
    rainbow.type = "button";
    rainbow.className = "draw-swatch is-rainbow";
    rainbow.setAttribute("data-color", "rainbow");
    var rainbowLabel = window.TaptitaptapI18n && window.TaptitaptapI18n.colorLabel ? window.TaptitaptapI18n.colorLabel("rainbow") : "Rainbow";
    rainbow.setAttribute("aria-label", rainbowLabel);
    rainbow.setAttribute("title", rainbowLabel);
    rainbow.setAttribute("aria-pressed", "false");
    rainbow.addEventListener("click", function () {
      unlockAudio();
      selected = "rainbow";
      markPalette();
      playSwatchPop();
    });
    palette.appendChild(rainbow);
    if (selected === "rainbow") {
      markPalette();
      return;
    }
    var ids = colorsForBoard().map(function (item) { return item.id; });
    if (ids.indexOf(selected) === -1) selected = ids[1] || ids[0];
    markPalette();
  }

  function onPointerDown(event) {
    if (!active) return;
    if (event.button != null && event.button !== 0) return;
    event.preventDefault();
    unlockAudio();
    try { canvas.setPointerCapture(event.pointerId); } catch (err) {}
    var point = canvasPoint(event);
    var stroke = {
      lastX: point.x,
      lastY: point.y,
      midX: point.x,
      midY: point.y,
      startX: point.x,
      startY: point.y,
      hue: rainbowHue,
      moved: false,
      color: autoMode() ? nextAutoColor() : null
    };
    strokes[event.pointerId] = stroke;
    paintDot(point.x, point.y, currentColor(stroke, 0));
    playStrokePing();
  }

  function onPointerMove(event) {
    var stroke = strokes[event.pointerId];
    if (!stroke) return;
    event.preventDefault();
    var point = canvasPoint(event);
    var dx = point.x - stroke.lastX;
    var dy = point.y - stroke.lastY;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (!stroke.moved) {
      var fromStartX = point.x - stroke.startX;
      var fromStartY = point.y - stroke.startY;
      if ((fromStartX * fromStartX + fromStartY * fromStartY) < TAP_SLOP * TAP_SLOP) return;
      stroke.moved = true;
    }
    var midX = (stroke.lastX + point.x) / 2;
    var midY = (stroke.lastY + point.y) / 2;
    var color = currentColor(stroke, selected === "rainbow" ? dist * 0.85 : 0);
    paintCurve(
      { x: stroke.midX, y: stroke.midY },
      { x: stroke.lastX, y: stroke.lastY },
      { x: midX, y: midY },
      color
    );
    stroke.lastX = point.x;
    stroke.lastY = point.y;
    stroke.midX = midX;
    stroke.midY = midY;
    if (selected === "rainbow") rainbowHue = stroke.hue;
  }

  function finishStroke(event) {
    var stroke = strokes[event.pointerId];
    if (!stroke) return;
    delete strokes[event.pointerId];
    if (stroke.moved) {
      paintCurve(
        { x: stroke.midX, y: stroke.midY },
        { x: stroke.lastX, y: stroke.lastY },
        { x: stroke.lastX, y: stroke.lastY },
        currentColor(stroke, 0)
      );
    }
    persistActive();
  }

  function bindCanvas() {
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", finishStroke);
    canvas.addEventListener("pointercancel", finishStroke);
    canvas.addEventListener("lostpointercapture", finishStroke);
  }

  function showUi() {
    if (scene) {
      scene.classList.add("is-drawing");
      scene.classList.toggle("is-draw-white", boardId === "draw-white");
      scene.classList.toggle("is-draw-black", boardId === "draw-black");
    }
    document.body.classList.toggle("is-draw-white", boardId === "draw-white");
    document.body.classList.toggle("is-draw-black", boardId === "draw-black");
    if (palette) palette.hidden = !paletteVisible();
    if (canvas) canvas.hidden = false;
  }

  function hideUi() {
    if (scene) {
      scene.classList.remove("is-drawing", "is-draw-white", "is-draw-black");
    }
    document.body.classList.remove("is-draw-white", "is-draw-black");
    if (palette) palette.hidden = true;
    if (canvas) canvas.hidden = true;
  }

  function enter(id) {
    if (!isDrawId(id) || !canvas) return;
    if (active && boardId && boardId !== id) persistActive();
    boardId = id;
    active = true;
    strokes = {};
    showUi();
    buildPalette();
    resizeCanvas(saved[boardId]);
  }

  function leave() {
    if (!active) {
      hideUi();
      return;
    }
    persistActive();
    strokes = {};
    active = false;
    hideUi();
  }

  function hide() {
    leave();
  }

  function clear() {
    if (!active) return;
    saved[boardId] = null;
    strokes = {};
    paintFill();
    poofClear();
    playClearSwoosh();
  }

  function resize() {
    if (!active) return;
    persistActive();
    resizeCanvas(saved[boardId]);
  }

  function hasInk() {
    if (!canvas || !ctx || !active) return false;
    var sample = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    var fill = isBlack() ? [16, 18, 24] : [255, 255, 255];
    for (var i = 0; i < sample.length; i += 16) {
      if (Math.abs(sample[i] - fill[0]) > 8 || Math.abs(sample[i + 1] - fill[1]) > 8 || Math.abs(sample[i + 2] - fill[2]) > 8) {
        return true;
      }
    }
    return false;
  }

  function init(options) {
    canvas = options.canvas;
    palette = options.palette;
    scene = options.scene;
    fx = options.fx;
    if (options.unlockAudio) unlockAudio = options.unlockAudio;
    if (options.soundOn) soundOn = options.soundOn;
    if (options.paletteVisible) paletteVisible = options.paletteVisible;
    if (!canvas) return;
    canvas.hidden = true;
    if (palette) palette.hidden = true;
    bindCanvas();
  }

  window.TaptitaptapDraw = {
    init: init,
    enter: enter,
    leave: leave,
    hide: hide,
    clear: clear,
    resize: resize,
    isActive: function () { return active; },
    board: function () { return boardId; },
    color: function () { return selected; },
    setColor: function (id) {
      selected = id;
      markPalette();
    },
    hasInk: hasInk,
    isDrawId: isDrawId,
    applySettings: function () {
      if (!active) return;
      if (palette) palette.hidden = !paletteVisible();
      if (paletteVisible()) buildPalette();
    }
  };
})();
