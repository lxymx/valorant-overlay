import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { fetchSettings, updateOverlay } from '../api';
import { DEFAULT_AGENT_SELECT } from '../data/agentSelectDefault';

const SettingsContext = createContext(null);
const STORAGE_KEY = 'overlay-hub-settings';

const DEFAULT_SETTINGS = {
  overlays: {
    agentSelect: { animation: true, visible: true, ...DEFAULT_AGENT_SELECT },
    mapBan: { animation: true, visible: true },
    mapBreakdown: { visible: true },
    teamBreakdown: { visible: true },
  },
};

function mergeDefaults(s) {
  if (!s) return { ...DEFAULT_SETTINGS };
  const out = { ...DEFAULT_SETTINGS, ...s, overlays: { ...DEFAULT_SETTINGS.overlays, ...(s.overlays || {}) } };
  if (out.overlays.agentSelect) {
    out.overlays.agentSelect = { ...DEFAULT_AGENT_SELECT, ...DEFAULT_SETTINGS.overlays.agentSelect, ...out.overlays.agentSelect };
    if (!out.overlays.agentSelect.leftTeam) out.overlays.agentSelect.leftTeam = DEFAULT_AGENT_SELECT.leftTeam;
    if (!out.overlays.agentSelect.rightTeam) out.overlays.agentSelect.rightTeam = DEFAULT_AGENT_SELECT.rightTeam;
  } else {
    out.overlays.agentSelect = { ...DEFAULT_SETTINGS.overlays.agentSelect };
  }
  return out;
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return mergeDefaults(JSON.parse(raw));
  } catch (e) { /* ignore */ }
  return mergeDefaults(null);
}

function saveLocal(s) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState(null);
  const [backend, setBackend] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const s = await fetchSettings();
      const merged = mergeDefaults(s);
      setSettings(merged);
      saveLocal(merged);
      setBackend(true);
      setError(null);
    } catch (e) {
      setBackend(false);
      const s = loadLocal();
      setSettings(s);
      setError(null);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 2000);
    const bc = new BroadcastChannel('overlay-hub');
    bc.onmessage = () => refresh();
    return () => {
      clearInterval(id);
      bc.close();
    };
  }, [refresh]);

  const setOverlay = useCallback(async (overlay, patch) => {
    setSettings((prev) => {
      const base = prev || loadLocal();
      const current = base.overlays?.[overlay] || {};
      const updatedOverlay = { ...current, ...patch };
      const updated = { ...base, overlays: { ...base.overlays, [overlay]: updatedOverlay } };
      saveLocal(updated);
      const bc = new BroadcastChannel('overlay-hub');
      bc.postMessage('update');
      bc.close();
      return updated;
    });
    if (backend) {
      try {
        const updated = await updateOverlay(overlay, patch);
        setSettings((prev) => (prev ? { ...prev, overlays: { ...prev.overlays, [overlay]: mergeDefaults({ overlays: { [overlay]: updated } }).overlays[overlay] } } : prev));
      } catch (e) {
        setBackend(false);
      }
    }
  }, [backend]);

  return (
    <SettingsContext.Provider value={{ settings, error, refresh, setOverlay }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
