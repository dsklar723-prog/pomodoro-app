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

// ─── Init ────────────────────────────────────────────
stats.init();
timer.init();
planner.init();