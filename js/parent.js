(function () {
  "use strict";

  var STORAGE_KEY = "taptitaptap-parent";
  var TRIPLE_MS = 800;
  var DEFAULTS = {
    words: "en",
    burpFart: true,
    gentle: false,
    palette: false,
    bubbles: true,
    timerMin: 0
  };

  var settings = loadSettings();
  var sleeping = false;
  var timerStarted = 0;
  var timerHandle = 0;
  var panel = null;
  var gearBtn = null;
  var sleepLayer = null;
  var listeners = [];

  function loadSettings() {
    var next = {
      words: DEFAULTS.words,
      burpFart: DEFAULTS.burpFart,
      gentle: DEFAULTS.gentle,
      palette: DEFAULTS.palette,
      bubbles: DEFAULTS.bubbles,
      timerMin: DEFAULTS.timerMin
    };
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return next;
      var parsed = JSON.parse(raw);
      if (parsed.words === "en" || parsed.words === "fi" || parsed.words === "off") next.words = parsed.words;
      if (typeof parsed.burpFart === "boolean") next.burpFart = parsed.burpFart;
      if (typeof parsed.gentle === "boolean") next.gentle = parsed.gentle;
      if (typeof parsed.palette === "boolean") next.palette = parsed.palette;
      if (typeof parsed.bubbles === "boolean") next.bubbles = parsed.bubbles;
      var timer = Number(parsed.timerMin);
      if (timer === 0 || timer === 10 || timer === 20 || timer === 30) next.timerMin = timer;
    } catch (err) {}
    return next;
  }

  function saveSettings() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (err) {}
  }

  function emit() {
    listeners.forEach(function (fn) {
      try { fn(settings); } catch (err) {}
    });
  }

  function isAndroidApp() {
    return !!(window.TaptitaptapAndroid && window.TaptitaptapAndroid.pinScreen);
  }

  function ensureDots(el) {
    if (el.querySelector(".lock-dots")) return;
    var dots = document.createElement("span");
    dots.className = "lock-dots";
    dots.innerHTML = "<i></i><i></i>";
    el.appendChild(dots);
  }

  function hint(el, count) {
    ensureDots(el);
    el.classList.remove("is-wiggle");
    void el.offsetWidth;
    el.classList.add("is-wiggle");
    el.classList.toggle("hint-1", count === 1);
    el.classList.toggle("hint-2", count >= 2);
    clearTimeout(el._hintTimer);
    el._hintTimer = setTimeout(function () {
      el.classList.remove("is-wiggle", "hint-1", "hint-2");
    }, 700);
  }

  function bindTriple(el, action) {
    if (!el) return;
    var taps = [];
    el.addEventListener("pointerup", function (event) {
      if (event.button != null && event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      var now = Date.now();
      taps = taps.filter(function (t) { return now - t < TRIPLE_MS; });
      taps.push(now);
      if (taps.length >= 3) {
        taps = [];
        el.classList.remove("is-wiggle", "hint-1", "hint-2");
        action(event);
        return;
      }
      hint(el, taps.length);
    });
    el.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
    });
  }

  function fillForm() {
    document.getElementById("setWords").value = settings.words;
    document.getElementById("setBurp").checked = settings.burpFart;
    document.getElementById("setGentle").checked = settings.gentle;
    document.getElementById("setPalette").checked = settings.palette;
    document.getElementById("setBubbles").checked = settings.bubbles;
    document.getElementById("setTimer").value = String(settings.timerMin);
    var pinRow = document.getElementById("androidPinRow");
    if (pinRow) pinRow.hidden = !isAndroidApp();
  }

  function readForm() {
    settings.words = document.getElementById("setWords").value;
    settings.burpFart = document.getElementById("setBurp").checked;
    settings.gentle = document.getElementById("setGentle").checked;
    settings.palette = document.getElementById("setPalette").checked;
    settings.bubbles = document.getElementById("setBubbles").checked;
    settings.timerMin = Number(document.getElementById("setTimer").value) || 0;
    saveSettings();
    emit();
    restartTimer();
  }

  function openPanel() {
    if (!panel) return;
    fillForm();
    panel.hidden = false;
  }

  function closePanel() {
    if (!panel) return;
    panel.hidden = true;
  }

  function setSleeping(on) {
    sleeping = !!on;
    document.body.classList.toggle("is-sleeping", sleeping);
    if (sleepLayer) sleepLayer.hidden = !sleeping;
    if (window.TaptitaptapWorld && window.TaptitaptapWorld.setNight) {
      window.TaptitaptapWorld.setNight(sleeping);
    }
    if (window.Taptitaptap && window.Taptitaptap.onSleep) window.Taptitaptap.onSleep(sleeping);
  }

  function continuePlay() {
    setSleeping(false);
    restartTimer();
  }

  function restartTimer() {
    clearTimeout(timerHandle);
    timerHandle = 0;
    timerStarted = Date.now();
    if (!settings.timerMin || sleeping) return;
    timerHandle = setTimeout(function () {
      setSleeping(true);
    }, settings.timerMin * 60 * 1000);
  }

  function startTimerOnPlay() {
    if (!timerStarted) restartTimer();
  }

  function onGear() {
    if (sleeping) {
      continuePlay();
      return;
    }
    if (panel && !panel.hidden) closePanel();
    else openPanel();
  }

  function init() {
    panel = document.getElementById("parentPanel");
    gearBtn = document.getElementById("gearBtn");
    sleepLayer = document.getElementById("sleepLayer");
    bindTriple(gearBtn, onGear);
    bindTriple(document.getElementById("soundBtn"), function () {
      if (window.Taptitaptap && window.Taptitaptap.toggleSound) window.Taptitaptap.toggleSound();
    });
    bindTriple(document.getElementById("resetBtn"), function () {
      if (window.Taptitaptap && window.Taptitaptap.reset) window.Taptitaptap.reset();
    });
    bindTriple(document.getElementById("fullBtn"), function () {
      if (window.Taptitaptap && window.Taptitaptap.toggleFullscreen) window.Taptitaptap.toggleFullscreen();
    });

    ["setWords", "setBurp", "setGentle", "setPalette", "setBubbles", "setTimer"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("change", readForm);
    });
    var closeBtn = document.getElementById("parentClose");
    if (closeBtn) closeBtn.addEventListener("click", closePanel);
    if (panel) {
      panel.addEventListener("pointerdown", function (event) {
        if (event.target === panel) closePanel();
      });
    }
    var pinBtn = document.getElementById("pinBtn");
    var unpinBtn = document.getElementById("unpinBtn");
    if (pinBtn) {
      pinBtn.addEventListener("click", function () {
        if (isAndroidApp()) window.TaptitaptapAndroid.pinScreen();
      });
    }
    if (unpinBtn) {
      unpinBtn.addEventListener("click", function () {
        if (isAndroidApp()) window.TaptitaptapAndroid.unpinScreen();
      });
    }
    fillForm();
  }

  window.TaptitaptapParent = {
    init: init,
    bindTriple: bindTriple,
    settings: function () { return settings; },
    get: function (key) { return settings[key]; },
    onChange: function (fn) { listeners.push(fn); },
    isSleeping: function () { return sleeping; },
    startTimerOnPlay: startTimerOnPlay,
    continuePlay: continuePlay,
    openPanel: openPanel,
    closePanel: closePanel,
    isAndroidApp: isAndroidApp
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
