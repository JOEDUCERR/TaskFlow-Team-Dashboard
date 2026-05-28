const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Persistence (simple JSON file, no native modules needed) ──────────────────
const DB_FILE = path.join(__dirname, 'db', 'data.json');

function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = { members: [], tasks: [], timelogs: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function saveDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── Members ───────────────────────────────────────────────────────────────────
app.get('/api/members', (req, res) => {
  const db = loadDB();
  res.json(db.members);
});

app.post('/api/members', (req, res) => {
  const { name, role, color } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  const db = loadDB();
  const member = { id: uuidv4(), name, role: role || '', color: color || '#6366f1', createdAt: new Date().toISOString() };
  db.members.push(member);
  saveDB(db);
  res.json(member);
});

app.put('/api/members/:id', (req, res) => {
  const db = loadDB();
  const idx = db.members.findIndex(m => m.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  db.members[idx] = { ...db.members[idx], ...req.body };
  saveDB(db);
  res.json(db.members[idx]);
});

app.delete('/api/members/:id', (req, res) => {
  const db = loadDB();
  db.members = db.members.filter(m => m.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

// ── Tasks ─────────────────────────────────────────────────────────────────────
app.get('/api/tasks', (req, res) => {
  const db = loadDB();
  res.json(db.tasks);
});

app.post('/api/tasks', (req, res) => {
  const { title, description, assignedTo, status, priority, dueDate, estimatedHours } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });
  const db = loadDB();
  const task = {
    id: uuidv4(),
    title,
    description: description || '',
    assignedTo: assignedTo || null,   // member id
    status: status || 'todo',         // todo | in_progress | review | done
    priority: priority || 'medium',   // low | medium | high | critical
    dueDate: dueDate || null,
    estimatedHours: estimatedHours || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.tasks.push(task);
  saveDB(db);
  res.json(task);
});

app.put('/api/tasks/:id', (req, res) => {
  const db = loadDB();
  const idx = db.tasks.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  db.tasks[idx] = { ...db.tasks[idx], ...req.body, updatedAt: new Date().toISOString() };
  saveDB(db);
  res.json(db.tasks[idx]);
});

app.delete('/api/tasks/:id', (req, res) => {
  const db = loadDB();
  db.tasks = db.tasks.filter(t => t.id !== req.params.id);
  // also remove timelogs for this task
  db.timelogs = db.timelogs.filter(l => l.taskId !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

// ── Time Logs ─────────────────────────────────────────────────────────────────
// A timelog is a session: { id, taskId, memberId, startTime, endTime, note }
app.get('/api/timelogs', (req, res) => {
  const db = loadDB();
  let logs = db.timelogs;
  if (req.query.memberId) logs = logs.filter(l => l.memberId === req.query.memberId);
  if (req.query.taskId)   logs = logs.filter(l => l.taskId   === req.query.taskId);
  res.json(logs);
});

app.post('/api/timelogs', (req, res) => {
  const { taskId, memberId, startTime, endTime, note } = req.body;
  if (!taskId || !memberId || !startTime) return res.status(400).json({ error: 'taskId, memberId, startTime required' });
  const db = loadDB();
  const log = {
    id: uuidv4(),
    taskId,
    memberId,
    startTime,
    endTime: endTime || null,
    note: note || '',
    createdAt: new Date().toISOString(),
  };
  db.timelogs.push(log);
  saveDB(db);
  res.json(log);
});

app.put('/api/timelogs/:id', (req, res) => {
  const db = loadDB();
  const idx = db.timelogs.findIndex(l => l.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  db.timelogs[idx] = { ...db.timelogs[idx], ...req.body };
  saveDB(db);
  res.json(db.timelogs[idx]);
});

app.delete('/api/timelogs/:id', (req, res) => {
  const db = loadDB();
  db.timelogs = db.timelogs.filter(l => l.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

// ── Analytics endpoint ────────────────────────────────────────────────────────
// Returns hours per member per task for charting
app.get('/api/analytics', (req, res) => {
  const db = loadDB();
  const result = {};

  db.timelogs.forEach(log => {
    if (!log.endTime) return; // skip active logs
    const hours = (new Date(log.endTime) - new Date(log.startTime)) / 3600000;
    if (!result[log.memberId]) result[log.memberId] = {};
    if (!result[log.memberId][log.taskId]) result[log.memberId][log.taskId] = 0;
    result[log.memberId][log.taskId] += hours;
  });

  // Enrich with names
  const out = db.members.map(m => ({
    member: m,
    tasks: Object.entries(result[m.id] || {}).map(([taskId, hours]) => {
      const task = db.tasks.find(t => t.id === taskId);
      return { taskId, taskTitle: task ? task.title : 'Deleted task', hours: Math.round(hours * 100) / 100 };
    }),
    totalHours: Object.values(result[m.id] || {}).reduce((a, b) => a + b, 0),
  }));

  res.json(out);
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n✅  TaskFlow running at http://localhost:${PORT}`);
  console.log(`\n🌐  To expose publicly (free, no domain needed):`);
  console.log(`    npx cloudflared tunnel --url http://localhost:${PORT}\n`);
});
