const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json({ limit: '25mb' }));

const DATA_FILE = path.join(__dirname, 'settings.json');
const AS_STATE_FILE = path.join(__dirname, 'agent-select-state.json');
const BD_STATE_FILE = path.join(__dirname, 'breakdown-state.json');
const MP_STATE_FILE = path.join(__dirname, 'map-pick-state.json');
const MB_STATE_FILE = path.join(__dirname, 'mapban-state.json');
const SK_STATE_FILE = path.join(__dirname, 'skirmish-state.json');

const DEFAULT_SETTINGS = {
  overlays: {
    agentSelect: { animation: true, visible: true },
    mapBan: { animation: true, visible: true },
    mapBreakdown: { visible: true },
    teamBreakdown: { visible: true },
  },
};

function loadSettings() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
  } catch (e) {
    // ignore
  }
  return { ...DEFAULT_SETTINGS };
}

function saveSettings(s) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(s, null, 2));
  } catch (e) {
    // ignore
  }
}

let settings = loadSettings();

// ---- agent select shared state (source of truth for OBS Browser Source) ----
function loadAsState() {
  try {
    if (fs.existsSync(AS_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(AS_STATE_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    // ignore
  }
  return {};
}

let asState = loadAsState();
const asClients = new Set();

function saveAsState(s) {
  try {
    fs.writeFileSync(AS_STATE_FILE, JSON.stringify(s));
  } catch (e) {
    // ignore
  }
}

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.get('/api/settings', (req, res) => res.json(settings));

app.post('/api/settings', (req, res) => {
  settings = { ...settings, ...req.body, overlays: { ...settings.overlays, ...(req.body.overlays || {}) } };
  saveSettings(settings);
  res.json(settings);
});

app.put('/api/settings/:overlay', (req, res) => {
  const { overlay } = req.params;
  if (!settings.overlays[overlay]) settings.overlays[overlay] = {};
  settings.overlays[overlay] = { ...settings.overlays[overlay], ...req.body };
  saveSettings(settings);
  res.json(settings.overlays[overlay]);
});

app.get('/api/agent-select-state', (req, res) => {
  if (String(req.headers.accept || '').includes('text/event-stream')) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(`data: ${JSON.stringify({ ...asState, _from: 'server' })}\n\n`);
    asClients.add(res);
    const ping = setInterval(() => {
      try { res.write(': ping\n\n'); } catch (e) { /* ignore */ }
    }, 25000);
    req.on('close', () => {
      clearInterval(ping);
      asClients.delete(res);
    });
    return;
  }
  res.json(asState);
});

app.post('/api/agent-select-state', (req, res) => {
  const from = req.get('x-client-id') || 'unknown';
  asState = { ...asState, ...(req.body || {}) };
  saveAsState(asState);
  const payload = `data: ${JSON.stringify({ ...asState, _from: from })}\n\n`;
  asClients.forEach((client) => {
    try { client.write(payload); } catch (e) { /* ignore */ }
  });
  res.json({ ok: true });
});

// ---- breakdown shared state (team + map breakdown overlays) ----
function loadBdState() {
  try {
    if (fs.existsSync(BD_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(BD_STATE_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    // ignore
  }
  return {};
}

let bdState = loadBdState();
const bdClients = new Set();

function saveBdState(s) {
  try {
    fs.writeFileSync(BD_STATE_FILE, JSON.stringify(s));
  } catch (e) {
    // ignore
  }
}

app.get('/api/breakdown-state', (req, res) => {
  if (String(req.headers.accept || '').includes('text/event-stream')) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(`data: ${JSON.stringify({ ...bdState, _from: 'server' })}\n\n`);
    bdClients.add(res);
    const ping = setInterval(() => {
      try { res.write(': ping\n\n'); } catch (e) { /* ignore */ }
    }, 25000);
    req.on('close', () => {
      clearInterval(ping);
      bdClients.delete(res);
    });
    return;
  }
  res.json(bdState);
});

app.post('/api/breakdown-state', (req, res) => {
  const from = req.get('x-client-id') || 'unknown';
  bdState = { ...bdState, ...(req.body || {}) };
  saveBdState(bdState);
  const payload = `data: ${JSON.stringify({ ...bdState, _from: from })}\n\n`;
  bdClients.forEach((client) => {
    try { client.write(payload); } catch (e) { /* ignore */ }
  });
  res.json({ ok: true });
});

// ---- map pick shared state (map pick overlay) ----
function loadMpState() {
  try {
    if (fs.existsSync(MP_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(MP_STATE_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    // ignore
  }
  return {};
}

let mpState = loadMpState();
const mpClients = new Set();

function saveMpState(s) {
  try {
    fs.writeFileSync(MP_STATE_FILE, JSON.stringify(s));
  } catch (e) {
    // ignore
  }
}

app.get('/api/map-pick-state', (req, res) => {
  if (String(req.headers.accept || '').includes('text/event-stream')) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(`data: ${JSON.stringify({ ...mpState, _from: 'server' })}\n\n`);
    mpClients.add(res);
    const ping = setInterval(() => {
      try { res.write(': ping\n\n'); } catch (e) { /* ignore */ }
    }, 25000);
    req.on('close', () => {
      clearInterval(ping);
      mpClients.delete(res);
    });
    return;
  }
  res.json(mpState);
});

app.post('/api/map-pick-state', (req, res) => {
  const from = req.get('x-client-id') || 'unknown';
  mpState = { ...mpState, ...(req.body || {}) };
  saveMpState(mpState);
  const payload = `data: ${JSON.stringify({ ...mpState, _from: from })}\n\n`;
  mpClients.forEach((client) => {
    try { client.write(payload); } catch (e) { /* ignore */ }
  });
  res.json({ ok: true });
});

// ---- mapban lower-third shared state (separate from map-pick) ----
function loadMbState() {
  try {
    if (fs.existsSync(MB_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(MB_STATE_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    // ignore
  }
  return {};
}

let mbState = loadMbState();
const mbClients = new Set();

function saveMbState(s) {
  try {
    fs.writeFileSync(MB_STATE_FILE, JSON.stringify(s));
  } catch (e) {
    // ignore
  }
}

app.get('/api/mapban-state', (req, res) => {
  if (String(req.headers.accept || '').includes('text/event-stream')) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(`data: ${JSON.stringify({ ...mbState, _from: 'server' })}\n\n`);
    mbClients.add(res);
    const ping = setInterval(() => {
      try { res.write(': ping\n\n'); } catch (e) { /* ignore */ }
    }, 25000);
    req.on('close', () => {
      clearInterval(ping);
      mbClients.delete(res);
    });
    return;
  }
  res.json(mbState);
});

app.post('/api/mapban-state', (req, res) => {
  const from = req.get('x-client-id') || 'unknown';
  mbState = { ...mbState, ...(req.body || {}) };
  saveMbState(mbState);
  const payload = `data: ${JSON.stringify({ ...mbState, _from: from })}\n\n`;
  mbClients.forEach((client) => {
    try { client.write(payload); } catch (e) { /* ignore */ }
  });
  res.json({ ok: true });
});

// ---- skirmish shared state (top scoreboard overlay) ----
function loadSkState() {
  try {
    if (fs.existsSync(SK_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SK_STATE_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    // ignore
  }
  return {};
}

let skState = loadSkState();
const skClients = new Set();

function saveSkState(s) {
  try {
    fs.writeFileSync(SK_STATE_FILE, JSON.stringify(s));
  } catch (e) {
    // ignore
  }
}

app.get('/api/skirmish-state', (req, res) => {
  if (String(req.headers.accept || '').includes('text/event-stream')) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(`data: ${JSON.stringify({ ...skState, _from: 'server' })}\n\n`);
    skClients.add(res);
    const ping = setInterval(() => {
      try { res.write(': ping\n\n'); } catch (e) { /* ignore */ }
    }, 25000);
    req.on('close', () => {
      clearInterval(ping);
      skClients.delete(res);
    });
    return;
  }
  res.json(skState);
});

app.post('/api/skirmish-state', (req, res) => {
  const from = req.get('x-client-id') || 'unknown';
  skState = { ...skState, ...(req.body || {}) };
  saveSkState(skState);
  const payload = `data: ${JSON.stringify({ ...skState, _from: from })}\n\n`;
  skClients.forEach((client) => {
    try { client.write(payload); } catch (e) { /* ignore */ }
  });
  res.json({ ok: true });
});

const PORT = process.env.PORT && Number(process.env.PORT) > 0 ? Number(process.env.PORT) : 4000;
app.listen(PORT, () => console.log(`Overlay hub server running on http://localhost:${PORT}`));
