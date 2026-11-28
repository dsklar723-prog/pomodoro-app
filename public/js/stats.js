// ─── Statistics (localStorage) ───────────────────────
const stats = {
  pomodoroCount: 0,
  todaySeconds: 0,
  date: '',

  init() {
    this.date = this.today();
    this.pomodoroCount = +local('pomo_' + this.date) || 0;
    this.todaySeconds = +local('secs_' + this.date) || 0;
    this.updateUI();
  },

  today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  },

  addPomodoro() {
    this.pomodoroCount++;
    localStorage.setItem('pomo_' + this.date, this.pomodoroCount);
    this.updateUI();
  },

  addSecond() {
    this.todaySeconds++;
    localStorage.setItem('secs_' + this.date, this.todaySeconds);
    this.updateUI();
  },

  updateUI() {
    dom('#pomodoro-count').textContent = this.pomodoroCount;
    dom('#today-minutes').textContent = Math.floor(this.todaySeconds / 60);
    dom('#planner-pomo-count').textContent = this.pomodoroCount;
    dom('#planner-total-minutes').textContent = Math.floor(this.todaySeconds / 60);
  }
};