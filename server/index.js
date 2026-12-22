const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'settings.json');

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

const PORT = process.env.PORT && Number(process.env.PORT) > 0 ? Number(process.env.PORT) : 4000;
app.listen(PORT, () => console.log(`Overlay hub server running on http://localhost:${PORT}`));
