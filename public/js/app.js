// ─── Helpers ─────────────────────────────────────────
function dom(s) { return document.querySelector(s); }
function local(k) { return localStorage.getItem(k); }

// ─── Tab switching ───────────────────────────────────
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    dom('#tab-' + tab.dataset.tab).classList.add('active');
  });
});

// ─── Dark mode ───────────────────────────────────────
(function() {
  const btn = document.querySelector('#theme-toggle');
  const saved = localStorage.getItem('darkMode');
  if (saved === '1') document.body.classList.add('dark');
  if (btn) {
    btn.addEventListener('click', () => {
      const d = document.body.classList.toggle('dark');
      localStorage.setItem('darkMode', d ? '1' : '0');
    });
  }
})();

// ─── Init ────────────────────────────────────────────
stats.init();
timer.init();
planner.init();