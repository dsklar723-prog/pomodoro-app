const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = 3000;

const VAULT_PATH = 'D:\\obsidian\\00_Заметки';
const CATEGORIES = {
  daily:   { folder: '01_Ежедневные', label: 'Ежедневные' },
  weekly:  { folder: '02_Еженедельные', label: 'Срочные' },
  monthly: { folder: '03_Долгосрочные', label: 'Долгосрочные' }
};

app.use(express.static('public'));
app.use(express.json({ limit: '2mb' }));

app.get('/api/notes/:cat', (req, res) => {
  const cat = CATEGORIES[req.params.cat];
  if (!cat) return res.status(404).json({ error: 'category not found' });
  const dir = path.join(VAULT_PATH, cat.folder);
  if (!fs.existsSync(dir)) return res.json({ files: [] });
  const files = fs.readdirSync(dir)
    .filter(f => f.endsWith('.md')).sort().reverse()
    .map(f => ({ name: f, path: path.join(dir, f), date: f.replace(/\.md$/, '') }))
    .slice(0, 30);
  res.json({ category: cat.label, files });
});

app.get('/api/note', (req, res) => {
  const fp = req.query.path;
  if (!fp || !fs.existsSync(fp)) return res.status(404).json({ error: 'file not found' });
  res.json({ content: fs.readFileSync(fp, 'utf-8') });
});

app.post('/api/note/save', (req, res) => {
  const { path: fp, content } = req.body;
  if (!fp || !content) return res.status(400).json({ error: 'path and content required' });
  try {
    fs.writeFileSync(fp, content, 'utf-8');
    res.json({ ok: true });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/status', (req, res) => {
  res.json({ obsidianConnected: fs.existsSync(VAULT_PATH), vaultPath: VAULT_PATH });
});

app.listen(PORT, () => {
  console.log('✓ Pomodoro app: http://localhost:' + PORT);
  console.log('✓ Vault: ' + VAULT_PATH);
});