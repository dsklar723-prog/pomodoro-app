// ─── Planner ─────────────────────────────────────────
const planner = {
  currentCat: null, currentFile: null, currentContent: '',

  async init() {
    await this.checkObsidian();
    this.animateCategories();
    this.bindClicks();
  },

  async checkObsidian() {
    try {
      const r = await fetch('/api/status');
      const d = await r.json();
      const el = dom('#obsidian-status');
      if (d.obsidianConnected) {
        el.textContent = '✓ Obsidian подключён — ' + d.vaultPath;
        el.className = 'planner-obsidian-status online';
      } else {
        el.textContent = '✗ Obsidian не подключён';
        el.className = 'planner-obsidian-status offline';
      }
    } catch(e) {
      dom('#obsidian-status').textContent = '✗ Сервер не запущен (npm start)';
      dom('#obsidian-status').className = 'planner-obsidian-status offline';
    }
  },

  animateCategories() {
    document.querySelectorAll('.planner-cat').forEach((el, i) => {
      setTimeout(() => el.classList.add('visible'), i * 200);
    });
  },

  bindClicks() {
    document.querySelectorAll('.planner-cat').forEach(el => {
      el.addEventListener('click', () => this.loadCategory(el.dataset.cat));
    });
  },

  async loadCategory(cat) {
    this.currentCat = cat;
    this.currentFile = null;
    dom('#planner-content').className = 'planner-content';
    dom('#planner-files').innerHTML = '<h3>📂 Загрузка…</h3>';
    try {
      const r = await fetch('/api/notes/' + cat);
      const d = await r.json();
      let html = '<h3>' + d.category + ' <span style="color:#888;font-size:0.8rem">(' + d.files.length + ')</span></h3>';
      if (d.files.length) {
        html += d.files.map(f =>
          '<div class="file-item" data-path="' + f.path + '">📄 ' + f.name.replace('.md','') + '</div>'
        ).join('');
      } else {
        html += '<p style="color:#888;font-size:0.85rem;padding:12px 0">Файлов нет</p>';
      }
      dom('#planner-files').innerHTML = html;
      dom('#planner-files').className = 'planner-files visible';
      document.querySelectorAll('.file-item').forEach(el => {
        el.addEventListener('click', () => this.toggleFile(el.dataset.path));
      });
    } catch(e) {
      dom('#planner-files').innerHTML = '<p style="color:#a33">Ошибка загрузки</p>';
    }
  },

  // ─── Toggle: клик → открыть, ещё клик → закрыть ─────
  async toggleFile(filepath) {
    if (this.currentFile === filepath) {
      this.closeFile();
      return;
    }
    this.currentFile = filepath;
    document.querySelectorAll('.file-item').forEach(el => el.classList.remove('active'));
    const el = [...document.querySelectorAll('.file-item')].find(e => e.dataset.path === filepath);
    if (el) el.classList.add('active');
    dom('#planner-content').innerHTML = '<h4 style="color:#888">Загрузка…</h4>';
    dom('#planner-content').className = 'planner-content visible';
    try {
      const r = await fetch('/api/note?path=' + encodeURIComponent(filepath));
      const d = await r.json();
      this.currentContent = d.content;
      this.showContent();
    } catch(e) {
      dom('#planner-content').innerHTML = '<p style="color:#a33">Ошибка загрузки</p>';
    }
  },

  closeFile() {
    this.currentFile = null;
    this.currentContent = '';
    dom('#planner-content').className = 'planner-content';
    document.querySelectorAll('.file-item').forEach(el => el.classList.remove('active'));
  },

  showContent() {
    const name = this.currentFile.split('/').pop().split('\\').pop();
    dom('#planner-content').innerHTML =
      '<h4>📄 ' + name + '</h4>' +
      '<div class="note-content" id="note-render">' + this.renderMD(this.currentContent) + '</div>' +
      '<textarea id="edit-area" style="display:none">' + 
        this.currentContent.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') + 
      '</textarea>';
    dom('#planner-content').className = 'planner-content visible';
    // привязать клики по чекбоксам
    document.querySelectorAll('.task-cb').forEach(cb => {
      cb.addEventListener('change', () => this.onTaskToggle(cb));
    });
  },

  // ─── Чекбокс переключён — найти строку в исходнике, переключить, перерисовать ──
  async onTaskToggle(cb) {
    const all = [...document.querySelectorAll('.task-cb')];
    const idx = all.indexOf(cb);
    if (idx < 0) return;

    const lines = this.currentContent.split('\n');
    const taskLineIds = [];
    lines.forEach((l, i) => {
      if (l.match(/^\s*[-*]\s+\[[ x]\]/i)) taskLineIds.push(i);
    });
    if (idx >= taskLineIds.length) return;
    const lineId = taskLineIds[idx];

    if (cb.checked) {
      lines[lineId] = lines[lineId].replace('[ ]', '[x]');
    } else {
      lines[lineId] = lines[lineId].replace('[x]', '[ ]').replace('[X]', '[ ]');
    }
    this.currentContent = lines.join('\n');

    // если есть edit-area — обновить
    const ea = dom('#edit-area');
    if (ea) ea.value = this.currentContent;

    // сохранить на сервер
    try {
      await fetch('/api/note/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: this.currentFile, content: this.currentContent })
      });
    } catch(e) {}

    // перерисовать блок контента, сохранив скролл
    const renderEl = dom('#note-render');
    if (renderEl) {
      const scroll = renderEl.scrollTop;
      renderEl.innerHTML = this.renderMD(this.currentContent);
      renderEl.scrollTop = scroll;
    }
    // перепривязать чекбоксы
    document.querySelectorAll('.task-cb').forEach(c => {
      c.addEventListener('change', () => this.onTaskToggle(c));
    });
  },

  // ─── Markdown → HTML ────────────────────────────────
  renderMD(md) {
    let h = md;
    // чекбоксы
    h = h.replace(/- \[ \]/g, '<label class="task-line"><input type="checkbox" class="task-cb"> <span>');
    h = h.replace(/- \[x\]/gi, '<label class="task-line task-done"><input type="checkbox" class="task-cb" checked> <span>');
    h = h.replace(/\n/g, '</span></label>\n');
    // заголовки
    h = h.replace(/^### (.+)$/gm, '</p><h5>$1</h5><p>');
    h = h.replace(/^## (.+)$/gm, '</p><h4>$1</h4><p>');
    h = h.replace(/^# (.+)$/gm, '</p><h3>$1</h3><p>');
    // жирный / курсив / ссылки
    h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    h = h.replace(/\*(.+?)\*/g, '<em>$1</em>');
    h = h.replace(/\[\[(.+?)\]\]/g, '<span class="wiki-link">$1</span>');
    // обычные пункты
    h = h.replace(/- (.+?)<\/span><\/label>/g, '<li>$1</li>');
    // параграфы
    h = h.replace(/\n{2,}/g, '</p><p>');
    return '<p>' + h + '</p>';
  }
};