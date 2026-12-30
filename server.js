const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB = path.join(__dirname, 'data.json');
const TYPES = ['Overflowing bin', 'Missed collection', 'Illegal dumping', 'Other'];
const STATUSES = ['Submitted', 'In Progress', 'Resolved'];
const sessions = new Map(); // login token -> user email

const hash = (password, salt) => crypto.scryptSync(password, salt, 32).toString('hex');
const makeUser = (name, email, password, role) => {
  const salt = crypto.randomBytes(8).toString('hex');
  return { name, email, salt, password: hash(password, salt), role };
};
const save = db => fs.writeFileSync(DB, JSON.stringify(db, null, 2));
const load = () => JSON.parse(fs.readFileSync(DB, 'utf8'));

// Create the data file with one admin account on first run
if (!fs.existsSync(DB)) save({ users: [makeUser('Admin', 'admin@waste.com', 'admin123', 'admin')], reports: [] });

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.get('/chart.js', (req, res) => res.sendFile(path.join(__dirname, 'node_modules/chart.js/dist/chart.umd.js')));

const text = v => (typeof v === 'string' ? v.trim() : '');
const login = (res, user) => {
  const token = crypto.randomBytes(16).toString('hex');
  sessions.set(token, user.email);
  res.json({ token, name: user.name, role: user.role });
};

app.post('/api/register', (req, res) => {
  const name = text(req.body.name), email = text(req.body.email).toLowerCase(), password = text(req.body.password);
  if (!name || !email.includes('@') || password.length < 6)
    return res.status(400).json({ error: 'Enter your name, a valid email and a password of 6+ characters.' });
  const db = load();
  if (db.users.some(u => u.email === email)) return res.status(400).json({ error: 'This email is already registered.' });
  const user = makeUser(name, email, password, 'user');
  db.users.push(user);
  save(db);
  login(res, user);
});

app.post('/api/login', (req, res) => {
  const user = load().users.find(u => u.email === text(req.body.email).toLowerCase());
  if (!user || user.password !== hash(text(req.body.password), user.salt))
    return res.status(401).json({ error: 'Wrong email or password.' });
  login(res, user);
});

// Everything below needs a logged-in user
function auth(req, res, next) {
  const email = sessions.get(req.headers.authorization);
  req.user = load().users.find(u => u.email === email);
  if (!req.user) return res.status(401).json({ error: 'Please sign in again.' });
  next();
}

app.get('/api/reports', auth, (req, res) => {
  const { reports } = load();
  res.json(req.user.role === 'admin' ? reports : reports.filter(r => r.email === req.user.email));
});

app.post('/api/reports', auth, (req, res) => {
  const type = text(req.body.type), location = text(req.body.location), details = text(req.body.details);
  if (!TYPES.includes(type) || !location || !details)
    return res.status(400).json({ error: 'Fill in the issue type, location and details.' });
  const db = load();
  const report = { id: db.reports.length + 1, type, location, details, status: 'Submitted',
    email: req.user.email, name: req.user.name, date: new Date().toLocaleDateString('en-IN') };
  db.reports.push(report);
  save(db);
  res.json(report);
});

app.put('/api/reports/:id', auth, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only.' });
  const db = load();
  const report = db.reports.find(r => r.id === Number(req.params.id));
  if (!report || !STATUSES.includes(req.body.status)) return res.status(400).json({ error: 'Invalid update.' });
  report.status = req.body.status;
  save(db);
  res.json(report);
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
