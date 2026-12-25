/* Floating timer & stopwatch - dipakai bersama oleh tikah.html dan gibran.html */
(function () {
  "use strict";

  if (document.getElementById("ftPanel")) return;

  var STORE_KEY = "floating-timer-settings-v1";

  function pad(n) { return String(n).padStart(2, "0"); }

  function clampInt(value, min, max, fallback) {
    var n = parseInt(value, 10);
    if (!isFinite(n)) n = fallback;
    return Math.min(max, Math.max(min, n));
  }

  function nowMs() {
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }

  function readSettings() {
    var m = 5;
    var s = 0;
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      m = clampInt(saved.m, 0, 599, 5);
      s = clampInt(saved.s, 0, 59, 0);
    } catch (error) { /* Tetap pakai bawaan jika penyimpanan diblokir. */ }
    if (m === 0 && s === 0) { m = 5; s = 0; }
    return { m: m, s: s };
  }

  // Bangun markup komponen sekali saja.
  var root = document.createElement("div");
  root.className = "ft-root";
  root.innerHTML = [
    '<section class="ft-panel" id="ftPanel" role="dialog" aria-modal="false" aria-label="Timer dan stopwatch" hidden>',
    '  <div class="ft-head">',
    '    <div class="ft-tabs" role="tablist" aria-label="Mode">',
    '      <button class="ft-tab" type="button" role="tab" id="ftTabTimer" aria-selected="true" aria-controls="ftPaneTimer" data-ft-mode="timer" tabindex="0">Timer</button>',
    '      <button class="ft-tab" type="button" role="tab" id="ftTabStopwatch" aria-selected="false" aria-controls="ftPaneStopwatch" data-ft-mode="stopwatch" tabindex="-1">Stopwatch</button>',
    '    </div>',
    '    <button class="ft-close" id="ftClose" type="button" aria-label="Tutup timer dan stopwatch">',
    '      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" d="M6 6l12 12M18 6 6 18"/></svg>',
    '    </button>',
    '  </div>',
    '  <div class="ft-body">',
    '    <div class="ft-pane" id="ftPaneTimer" role="tabpanel" aria-labelledby="ftTabTimer">',
    '      <p class="ft-display" id="ftTimerDisplay" aria-live="off">05:00</p>',
    '      <p class="ft-status" id="ftTimerStatus" role="status" aria-live="polite"></p>',
    '      <div class="ft-settings">',
    '        <label class="ft-field">Menit<input id="ftMinutes" type="number" inputmode="numeric" min="0" max="599" step="1" value="5"></label>',
    '        <span class="ft-sep" aria-hidden="true">:</span>',
    '        <label class="ft-field">Detik<input id="ftSeconds" type="number" inputmode="numeric" min="0" max="59" step="1" value="0"></label>',
    '      </div>',
    '      <div class="ft-presets" role="group" aria-label="Pilihan cepat">',
    '        <button class="ft-chip" type="button" data-ft-preset="60">1 mnt</button>',
    '        <button class="ft-chip" type="button" data-ft-preset="180">3 mnt</button>',
    '        <button class="ft-chip" type="button" data-ft-preset="300">5 mnt</button>',
    '        <button class="ft-chip" type="button" data-ft-preset="600">10 mnt</button>',
    '        <button class="ft-chip" type="button" data-ft-preset="900">15 mnt</button>',
    '        <button class="ft-chip" type="button" data-ft-preset="1500">25 mnt</button>',
    '      </div>',
    '      <div class="ft-actions">',
    '        <button class="ft-btn ft-btn-primary" id="ftTimerStart" type="button">Mulai</button>',
    '        <button class="ft-btn" id="ftTimerReset" type="button">Reset</button>',
    '      </div>',
    '    </div>',
    '    <div class="ft-pane" id="ftPaneStopwatch" role="tabpanel" aria-labelledby="ftTabStopwatch" hidden>',
    '      <p class="ft-display" id="ftSwDisplay">00:00.00</p>',
    '      <div class="ft-actions">',
    '        <button class="ft-btn ft-btn-primary" id="ftSwStart" type="button">Mulai</button>',
    '        <button class="ft-btn" id="ftSwReset" type="button">Reset</button>',
    '      </div>',
    '    </div>',
    '  </div>',
    '</section>',
    '<button class="ft-fab" id="ftFab" type="button" aria-expanded="false" aria-controls="ftPanel" aria-label="Buka timer dan stopwatch">',
    '  <span class="ft-fab-dot" aria-hidden="true"></span>',
    '  <svg class="ft-fab-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4l2.5 1.5M9 2h6M12 2v3M19 5l1.5 1.5"/></svg>',
    '  <span class="ft-fab-label">Timer</span>',
    '</button>'
  ].join("\n");
  document.body.appendChild(root);

  var $ = function (id) { return document.getElementById(id); };
  var fab = $("ftFab");
  var panel = $("ftPanel");
  var closeBtn = $("ftClose");
  var minutesEl = $("ftMinutes");
  var secondsEl = $("ftSeconds");
  var timerDisplay = $("ftTimerDisplay");
  var timerStatus = $("ftTimerStatus");
  var timerStartBtn = $("ftTimerStart");
  var timerResetBtn = $("ftTimerReset");
  var swDisplay = $("ftSwDisplay");
  var swStartBtn = $("ftSwStart");
  var swResetBtn = $("ftSwReset");
  var paneTimer = $("ftPaneTimer");
  var paneStopwatch = $("ftPaneStopwatch");
  var chips = Array.prototype.slice.call(panel.querySelectorAll("[data-ft-preset]"));
  var tabs = Array.prototype.slice.call(panel.querySelectorAll("[data-ft-mode]"));

  var settings = readSettings();
  minutesEl.value = settings.m;
  secondsEl.value = settings.s;

  var timer = {
    durationMs: (settings.m * 60 + settings.s) * 1000,
    remainingMs: (settings.m * 60 + settings.s) * 1000,
    endAt: 0,
    running: false,
    interval: null,
    done: false
  };

  var stopwatch = {
    accMs: 0,
    startAt: 0,
    running: false,
    interval: null
  };

  var audioCtx = null;

  function saveSettings() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ m: settings.m, s: settings.s }));
    } catch (error) { /* Abaikan jika penyimpanan diblokir. */ }
  }

  function formatCountdown(ms) {
    var total = Math.max(0, Math.ceil(ms / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    return h > 0 ? h + ":" + pad(m) + ":" + pad(s) : pad(m) + ":" + pad(s);
  }

  function formatStopwatch(ms) {
    var totalCs = Math.max(0, Math.floor(ms / 10));
    var cs = totalCs % 100;
    var totalSec = Math.floor(totalCs / 100);
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    var base = h > 0 ? h + ":" + pad(m) + ":" + pad(s) : pad(m) + ":" + pad(s);
    return base + "." + pad(cs);
  }

  function renderTimer() {
    timerDisplay.textContent = formatCountdown(timer.remainingMs);
  }

  function renderStopwatch() {
    var elapsed = stopwatch.running ? Math.max(0, nowMs() - stopwatch.startAt) : stopwatch.accMs;
    swDisplay.textContent = formatStopwatch(elapsed);
  }

  function syncFab() {
    var running = timer.running || stopwatch.running;
    var done = timer.done && !timer.running && !stopwatch.running;
    fab.classList.toggle("is-running", running);
    fab.classList.toggle("is-done", done);
    if (running) fab.setAttribute("aria-label", "Timer berjalan. Buka timer dan stopwatch");
    else if (done) fab.setAttribute("aria-label", "Timer selesai. Buka timer dan stopwatch");
    else fab.setAttribute("aria-label", "Buka timer dan stopwatch");
  }

  function syncTimerControls() {
    var totalMs = timer.durationMs;
    timerStartBtn.disabled = !(timer.running || totalMs > 0);
    timerStartBtn.textContent = timer.running ? "Jeda" : (timer.remainingMs > 0 && timer.remainingMs < totalMs ? "Lanjut" : "Mulai");
    minutesEl.disabled = timer.running;
    secondsEl.disabled = timer.running;
    chips.forEach(function (chip) {
      chip.disabled = timer.running;
      chip.classList.toggle("is-active", totalMs === Number(chip.dataset.ftPreset) * 1000);
    });
    timerDisplay.classList.toggle("is-done", timer.done);
    syncFab();
  }

  function syncStopwatchControls() {
    swStartBtn.textContent = stopwatch.running ? "Jeda" : (stopwatch.accMs > 0 ? "Lanjut" : "Mulai");
    syncFab();
  }

  function applyDuration(normalizeInputs) {
    var m = clampInt(minutesEl.value, 0, 599, 0);
    var s = clampInt(secondsEl.value, 0, 59, 0);
    if (normalizeInputs) {
      minutesEl.value = m;
      secondsEl.value = s;
    }
    settings = { m: m, s: s };
    saveSettings();
    timer.durationMs = (m * 60 + s) * 1000;
    if (!timer.running) {
      timer.remainingMs = timer.durationMs;
      timer.done = false;
      timerStatus.textContent = "";
      renderTimer();
    }
    syncTimerControls();
  }

  function ensureAudio() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch (error) { audioCtx = null; }
  }

  function playAlarm() {
    if (!audioCtx) return;
    try {
      var startAt = audioCtx.currentTime + 0.02;
      [0, 0.24, 0.48].forEach(function (offset, index) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = index === 1 ? 1040 : 880;
        gain.gain.setValueAtTime(0.0001, startAt + offset);
        gain.gain.exponentialRampToValueAtTime(0.3, startAt + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + offset + 0.18);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(startAt + offset);
        osc.stop(startAt + offset + 0.2);
      });
    } catch (error) { /* Suara alarm opsional. */ }
  }

  function finishTimer() {
    clearInterval(timer.interval);
    timer.interval = null;
    timer.running = false;
    timer.remainingMs = 0;
    timer.done = true;
    renderTimer();
    timerStatus.textContent = "Waktu habis!";
    syncTimerControls();
    playAlarm();
    try { if (navigator.vibrate) navigator.vibrate([250, 120, 250]); } catch (error) { /* Getaran opsional. */ }
  }

  function tickTimer() {
    if (!timer.running) return;
    var left = timer.endAt - nowMs();
    if (left <= 0) {
      finishTimer();
      return;
    }
    timer.remainingMs = left;
    renderTimer();
  }

  function toggleTimer() {
    if (timer.running) {
      timer.remainingMs = Math.max(0, timer.endAt - nowMs());
      timer.running = false;
      clearInterval(timer.interval);
      timer.interval = null;
      if (timer.remainingMs <= 0) { finishTimer(); return; }
      renderTimer();
      syncTimerControls();
      return;
    }
    var ms = timer.remainingMs > 0 ? timer.remainingMs : timer.durationMs;
    if (ms <= 0) return;
    ensureAudio();
    timer.remainingMs = ms;
    timer.endAt = nowMs() + ms;
    timer.running = true;
    timer.done = false;
    timerStatus.textContent = "";
    timer.interval = setInterval(tickTimer, 100);
    renderTimer();
    syncTimerControls();
  }

  function resetTimer() {
    clearInterval(timer.interval);
    timer.interval = null;
    timer.running = false;
    timer.done = false;
    timer.remainingMs = timer.durationMs;
    timerStatus.textContent = "";
    renderTimer();
    syncTimerControls();
  }

  function tickStopwatch() {
    if (!stopwatch.running) return;
    if (!panel.hidden) renderStopwatch();
  }

  function toggleStopwatch() {
    if (stopwatch.running) {
      stopwatch.accMs = Math.max(0, nowMs() - stopwatch.startAt);
      stopwatch.running = false;
      clearInterval(stopwatch.interval);
      stopwatch.interval = null;
      renderStopwatch();
      syncStopwatchControls();
      return;
    }
    stopwatch.startAt = nowMs() - stopwatch.accMs;
    stopwatch.running = true;
    stopwatch.interval = setInterval(tickStopwatch, 33);
    renderStopwatch();
    syncStopwatchControls();
  }

  function resetStopwatch() {
    clearInterval(stopwatch.interval);
    stopwatch.interval = null;
    stopwatch.running = false;
    stopwatch.accMs = 0;
    stopwatch.startAt = 0;
    renderStopwatch();
    syncStopwatchControls();
  }

  function setMode(mode) {
    tabs.forEach(function (tab) {
      var active = tab.dataset.ftMode === mode;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    paneTimer.hidden = mode !== "timer";
    paneStopwatch.hidden = mode !== "stopwatch";
  }

  function openPanel() {
    panel.hidden = false;
    panel.classList.remove("is-open");
    void panel.offsetWidth;
    panel.classList.add("is-open");
    fab.setAttribute("aria-expanded", "true");
    renderTimer();
    renderStopwatch();
    syncTimerControls();
    syncStopwatchControls();
    var activeTab = tabs.filter(function (tab) {
      return tab.getAttribute("aria-selected") === "true";
    })[0] || tabs[0];
    activeTab.focus({ preventScroll: true });
  }

  function closePanel(refocus) {
    panel.hidden = true;
    panel.classList.remove("is-open");
    fab.setAttribute("aria-expanded", "false");
    if (refocus) fab.focus({ preventScroll: true });
  }

  // Event pengaturan timer.
  minutesEl.addEventListener("input", function () {
    if (!timer.running) applyDuration(false);
  });
  secondsEl.addEventListener("input", function () {
    if (!timer.running) applyDuration(false);
  });
  minutesEl.addEventListener("change", function () {
    if (!timer.running) applyDuration(true);
  });
  secondsEl.addEventListener("change", function () {
    if (!timer.running) applyDuration(true);
  });
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      if (timer.running) return;
      var totalSec = Number(chip.dataset.ftPreset);
      minutesEl.value = Math.floor(totalSec / 60);
      secondsEl.value = totalSec % 60;
      applyDuration(true);
    });
  });

  timerStartBtn.addEventListener("click", toggleTimer);
  timerResetBtn.addEventListener("click", resetTimer);
  swStartBtn.addEventListener("click", toggleStopwatch);
  swResetBtn.addEventListener("click", resetStopwatch);

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () { setMode(tab.dataset.ftMode); });
    tab.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      var step = event.key === "ArrowRight" ? 1 : tabs.length - 1;
      var next = tabs[(index + step) % tabs.length];
      next.focus();
      setMode(next.dataset.ftMode);
    });
  });

  fab.addEventListener("click", function () {
    if (panel.hidden) openPanel();
    else closePanel(true);
  });
  closeBtn.addEventListener("click", function () { closePanel(true); });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !panel.hidden) {
      event.preventDefault();
      closePanel(true);
    }
  });
  document.addEventListener("pointerdown", function (event) {
    if (panel.hidden) return;
    if (panel.contains(event.target) || fab.contains(event.target)) return;
    closePanel(false);
  });

  // Tampilan awal.
  renderTimer();
  renderStopwatch();
  syncTimerControls();
  syncStopwatchControls();
})();
