// ─── Pomodoro Timer ──────────────────────────────────
const timer = {
  focusMin: 25, breakMin: 5, timeLeft: 25 * 60,
  phase: 'focus', running: false, interval: null,
  pipActive: false,

  init() {
    try {
      const raw = localStorage.getItem('timerSettings');
      if (raw) { const s = JSON.parse(raw); this.focusMin = s.f || 25; this.breakMin = s.b || 5; }
    } catch(e) {}
    this.timeLeft = this.focusMin * 60;
    const elF = document.querySelector('#focus-minutes');
    const elB = document.querySelector('#break-minutes');
    if (elF) elF.value = this.focusMin;
    if (elB) elB.value = this.breakMin;
    this.syncDisplay();
  },

  start() {
    if (this.running) return;
    if (this.timeLeft <= 0) { this.timeLeft = this.focusMin * 60; this.phase = 'focus'; }
    this.running = true;
    const btn = document.querySelector('#btn-start');
    if (btn) { btn.textContent = '⏳'; btn.disabled = true; }
    this.interval = setInterval(() => this.tick(), 1000);
  },

  pause() {
    this.running = false;
    if (this.interval) { clearInterval(this.interval); this.interval = null; }
    const btn = document.querySelector('#btn-start');
    if (btn) { btn.textContent = '▶ Продолжить'; btn.disabled = false; }
  },

  reset() {
    this.pause();
    this.phase = 'focus';
    this.timeLeft = this.focusMin * 60;
    this.syncDisplay();
    const p = document.querySelector('#timer-phase');
    if (p) p.textContent = 'Фокус';
    const b = document.querySelector('.tomato-body');
    if (b) b.setAttribute('fill', '#e74c3c');
  },

  tick() {
    this.timeLeft--;
    this.syncDisplay();
    if (this.timeLeft > 0) return;
    this.pause();
    this.beep();
    if (this.phase === 'focus') {
      stats.addPomodoro();
      this.timeLeft = this.breakMin * 60;
      this.phase = 'break';
      const p = document.querySelector('#timer-phase');
      if (p) p.textContent = '☕ Перерыв';
      const b = document.querySelector('.tomato-body');
      if (b) b.setAttribute('fill', '#3498db');
      this.start();
    } else {
      this.phase = 'stopped';
      const p = document.querySelector('#timer-phase');
      if (p) p.textContent = '✅ Цикл завершён';
      const b = document.querySelector('.tomato-body');
      if (b) b.setAttribute('fill', '#e74c3c');
      const btn = document.querySelector('#btn-start');
      if (btn) { btn.textContent = '▶ Старт'; btn.disabled = false; }
    }
  },

  syncDisplay() {
    const ts = this.timeLeft;
    const phaseSec = (this.phase === 'focus') ? this.focusMin * 60 : this.breakMin * 60;
    const m = String(Math.floor(ts / 60)).padStart(2, '0');
    const s = String(ts % 60).padStart(2, '0');
    const d = document.querySelector('#timer-display');
    if (d) d.textContent = m + ':' + s;
    // кольцо
    const pct = (phaseSec > 0) ? (ts / phaseSec) : 0;
    const ring = document.querySelector('.tomato-ring');
    if (ring) ring.style.strokeDashoffset = String(Math.round(553 * (1 - pct)));
    // PiP
    this.syncPip();
  },

  beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.type = 'sine'; osc.frequency.value = 880;
      osc.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);
      setTimeout(() => {
        const o2 = ctx.createOscillator();
        o2.frequency.value = 660; o2.connect(ctx.destination);
        o2.start(ctx.currentTime); o2.stop(ctx.currentTime + 0.3);
      }, 280);
    } catch(e) {}
  },

  updateSettings() {
    const elF = document.querySelector('#focus-minutes');
    const elB = document.querySelector('#break-minutes');
    this.focusMin = elF ? +elF.value : 25;
    this.breakMin = elB ? +elB.value : 5;
    localStorage.setItem('timerSettings', JSON.stringify({ f: this.focusMin, b: this.breakMin }));
    if (!this.running) {
      this.timeLeft = this.focusMin * 60;
      this.phase = 'focus';
      this.syncDisplay();
      const p = document.querySelector('#timer-phase');
      if (p) p.textContent = 'Фокус';
      const b = document.querySelector('.tomato-body');
      if (b) b.setAttribute('fill', '#e74c3c');
    }
  },

  // ─── PiP ───────────────────────────────────────────
  togglePip() {
    this.pipActive = !this.pipActive;
    const pip = document.querySelector('#pip-timer');
    if (!pip) return;
    if (this.pipActive) {
      pip.removeAttribute('hidden');
      pip.style.display = 'flex';
      this.syncPip();
    } else {
      pip.setAttribute('hidden', '');
      pip.style.display = '';
    }
    const btn = document.querySelector('#btn-pip');
    if (btn) btn.textContent = this.pipActive ? '📌 Скрыть' : '📌 PiP';
  },

  syncPip() {
    const pip = document.querySelector('#pip-timer');
    if (!pip || pip.hasAttribute('hidden')) return;
    const ts = this.timeLeft;
    const m = String(Math.floor(ts / 60)).padStart(2, '0');
    const s = String(ts % 60).padStart(2, '0');
    const pt = document.querySelector('.pip-time');
    if (pt) pt.textContent = m + ':' + s;
    const dot = document.querySelector('.pip-dot');
    if (dot) {
      if (this.running) {
        dot.style.background = (this.phase === 'focus') ? '#2ecc71' : '#f39c12';
      } else {
        dot.style.background = '#aaa';
      }
    }
  }
};

// ─── Event listeners ────────────────────────────────
document.querySelector('#btn-start')?.addEventListener('click', () => timer.start());
document.querySelector('#btn-pause')?.addEventListener('click', () => timer.pause());
document.querySelector('#btn-reset')?.addEventListener('click', () => timer.reset());
document.querySelector('#btn-pip')?.addEventListener('click', () => timer.togglePip());
document.querySelector('#focus-minutes')?.addEventListener('change', () => timer.updateSettings());
document.querySelector('#break-minutes')?.addEventListener('change', () => timer.updateSettings());

// ─── PiP drag ────────────────────────────────────────
(function() {
  const pip = document.querySelector('#pip-timer');
  if (!pip) return;
  let dx = 0, dy = 0, dragging = false;
  pip.addEventListener('mousedown', e => {
    dragging = true;
    const rect = pip.getBoundingClientRect();
    dx = e.clientX - rect.left;
    dy = e.clientY - rect.top;
    pip.style.cursor = 'grabbing';
    e.preventDefault();
  });
  document.addEventListener('mousemove', e => {
    if (!dragging) return;
    pip.style.left = (e.clientX - dx) + 'px';
    pip.style.top = (e.clientY - dy) + 'px';
    pip.style.right = 'auto';
    pip.style.bottom = 'auto';
  });
  document.addEventListener('mouseup', () => {
    dragging = false;
    pip.style.cursor = 'grab';
  });
})();

// ─── Клик по PiP → вернуться на вкладку таймера ────
document.querySelector('#pip-timer')?.addEventListener('click', () => {
  if (timer.pipActive) timer.togglePip();
  const tabs = document.querySelectorAll('.tab');
  if (tabs.length) tabs[0].click();
});