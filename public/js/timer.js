// ─── Pomodoro Timer ──────────────────────────────────
const timer = {
  focusMin: 25, breakMin: 5, timeLeft: 25 * 60,
  phase: 'focus', running: false, interval: null,

  init() {
    const saved = JSON.parse(localStorage.getItem('timerSettings'));
    if (saved) { this.focusMin = saved.f; this.breakMin = saved.b; }
    this.timeLeft = this.focusMin * 60;
    dom('#focus-minutes').value = this.focusMin;
    dom('#break-minutes').value = this.breakMin;
    this.updateDisplay();
  },

  start() {
    if (this.running) return;
    if (this.timeLeft <= 0) { this.timeLeft = this.focusMin * 60; this.phase = 'focus'; }
    this.running = true;
    dom('#btn-start').textContent = '⏳';
    dom('#btn-start').disabled = true;
    this.interval = setInterval(() => this.tick(), 1000);
  },

  pause() {
    this.running = false;
    if (this.interval) { clearInterval(this.interval); this.interval = null; }
    dom('#btn-start').textContent = '▶ Продолжить';
    dom('#btn-start').disabled = false;
  },

  reset() {
    this.pause();
    this.phase = 'focus';
    this.timeLeft = this.focusMin * 60;
    this.updateDisplay();
    dom('#timer-phase').textContent = 'Фокус';
    dom('.tomato-body').setAttribute('fill', '#e74c3c');
  },

  tick() {
    this.timeLeft--;
    this.updateDisplay();
    if (this.timeLeft > 0) return;

    // Timer reached 0
    this.pause();
    this.beep();

    if (this.phase === 'focus') {
      stats.addPomodoro();
      this.timeLeft = this.breakMin * 60;
      this.phase = 'break';
      dom('#timer-phase').textContent = '☕ Перерыв';
      dom('.tomato-body').setAttribute('fill', '#3498db');
      this.start();
    } else {
      this.phase = 'stopped';
      dom('#timer-phase').textContent = '✅ Цикл завершён';
      dom('.tomato-body').setAttribute('fill', '#e74c3c');
      dom('#btn-start').textContent = '▶ Старт';
      dom('#btn-start').disabled = false;
    }
  },

  updateDisplay() {
    const totalSec = this.timeLeft;
    const phaseSec = (this.phase === 'focus') ? this.focusMin * 60 : this.breakMin * 60;
    const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    dom('#timer-display').textContent = m + ':' + s;
    // ring animation
    const pct = (phaseSec > 0) ? (totalSec / phaseSec) : 0;
    const ring = dom('.tomato-ring');
    if (ring) ring.style.strokeDashoffset = String(Math.round(553 * (1 - pct)));
  },

  beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 880;
      osc.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);
    } catch(e) { /* звук не обязателен */ }
  },

  updateSettings() {
    this.focusMin = +dom('#focus-minutes').value;
    this.breakMin = +dom('#break-minutes').value;
    localStorage.setItem('timerSettings', JSON.stringify({ f: this.focusMin, b: this.breakMin }));
    if (!this.running) {
      this.timeLeft = this.focusMin * 60;
      this.phase = 'focus';
      this.updateDisplay();
      dom('#timer-phase').textContent = 'Фокус';
    }
  }
};

document.querySelector('#btn-start').addEventListener('click', () => timer.start());
document.querySelector('#btn-pause').addEventListener('click', () => timer.pause());
document.querySelector('#btn-reset').addEventListener('click', () => timer.reset());
document.querySelector('#focus-minutes').addEventListener('change', () => timer.updateSettings());
document.querySelector('#break-minutes').addEventListener('change', () => timer.updateSettings());