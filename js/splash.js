(function () {
  "use strict";

  var MIN_MS = 2500;
  var splash = document.getElementById("splash");
  var bar = document.getElementById("splashBar");
  var hideBox = document.getElementById("splashHide");
  var parentApi = window.TaptitaptapParent;
  var started = Date.now();
  var loaded = 0;
  var total = 1;
  var assetsReady = false;
  var dismissed = false;
  var hideTimer = 0;

  function showTips() {
    if (parentApi && parentApi.get) return parentApi.get("showTips") !== false;
    try {
      var raw = localStorage.getItem("taptitaptap-parent");
      if (!raw) return true;
      var parsed = JSON.parse(raw);
      if (typeof parsed.showTips === "boolean") return parsed.showTips;
    } catch (err) {}
    return true;
  }

  function setProgress(value) {
    if (!bar) return;
    var pct = Math.max(0, Math.min(100, Math.round(value * 100)));
    bar.style.width = pct + "%";
  }

  function collectUrls() {
    var urls = [];
    var seen = {};
    function add(url) {
      if (!url || seen[url]) return;
      seen[url] = true;
      urls.push(url);
    }
    add("assets/img/cow.png");
    add("assets/img/meadow.jpg");
    add("assets/img/meadow-portrait.jpg");
    add("assets/fonts/Fredoka.woff2");
    var themes = window.TAPTITAPTAP_THEMES || [];
    themes.forEach(function (theme) {
      add(theme.bgLand);
      add(theme.bgPort);
      (theme.objects || []).forEach(function (obj) {
        add("assets/img/" + obj.id + ".png");
        add("assets/anim/" + obj.id + ".webp");
        add("assets/audio/" + obj.id + ".mp3");
      });
    });
    return urls;
  }

  function loadOne(url) {
    return new Promise(function (resolve) {
      if (/\.(mp3)$/i.test(url)) {
        var audio = new Audio();
        var done = false;
        function finish() {
          if (done) return;
          done = true;
          resolve();
        }
        audio.preload = "auto";
        audio.addEventListener("canplaythrough", finish, { once: true });
        audio.addEventListener("error", finish, { once: true });
        audio.src = url;
        setTimeout(finish, 4000);
        return;
      }
      if (/\.woff2$/i.test(url)) {
        if (document.fonts && document.fonts.load) {
          document.fonts.load('16px "Fredoka"').then(resolve, resolve);
        } else {
          resolve();
        }
        return;
      }
      var img = new Image();
      img.onload = img.onerror = function () { resolve(); };
      img.src = url;
    });
  }

  function unlockAudio() {
    if (window.Taptitaptap && window.Taptitaptap.unlockAudio) {
      window.Taptitaptap.unlockAudio();
    }
  }

  function persistSkip() {
    if (hideBox && hideBox.checked && parentApi && parentApi.setShowTips) {
      parentApi.setShowTips(false);
    }
  }

  function hideSplash() {
    if (dismissed || !splash) return;
    dismissed = true;
    persistSkip();
    splash.classList.add("is-done");
    splash.setAttribute("hidden", "");
    document.body.classList.remove("is-splashing");
    if (window.TaptitaptapI18n) window.TaptitaptapI18n.apply();
  }

  function maybeHide() {
    if (dismissed) return;
    if (!assetsReady) return;
    var wait = Math.max(0, MIN_MS - (Date.now() - started));
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideSplash, wait);
  }

  function dismissByTap(event) {
    if (!splash || dismissed) return;
    if (event.target && (event.target.id === "splashHide" || (event.target.closest && event.target.closest(".splash-skip")))) {
      return;
    }
    unlockAudio();
    hideSplash();
  }

  function startPreload() {
    var urls = collectUrls();
    total = Math.max(1, urls.length);
    loaded = 0;
    setProgress(0.04);
    urls.forEach(function (url) {
      loadOne(url).then(function () {
        loaded += 1;
        setProgress(loaded / total);
        if (loaded >= total) {
          assetsReady = true;
          setProgress(1);
          maybeHide();
        }
      });
    });
  }

  function skipSplash() {
    if (!splash) return;
    dismissed = true;
    splash.classList.add("is-done");
    splash.setAttribute("hidden", "");
    document.body.classList.remove("is-splashing");
  }

  if (!splash) return;

  if (!showTips()) {
    skipSplash();
    return;
  }

  document.body.classList.add("is-splashing");
  splash.addEventListener("pointerup", dismissByTap);
  if (hideBox) {
    hideBox.addEventListener("click", function (event) {
      event.stopPropagation();
    });
    hideBox.addEventListener("pointerup", function (event) {
      event.stopPropagation();
    });
  }
  if (window.TaptitaptapI18n) window.TaptitaptapI18n.apply(splash);
  startPreload();
  setTimeout(function () {
    assetsReady = true;
    maybeHide();
  }, 8000);
})();
