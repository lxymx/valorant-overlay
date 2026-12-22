import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'as-state';
const CHANNEL = 'as-state';

export const DEFAULT_AS_STATE = {
  dataState: 'closed',
  animation: true,
  isVisible: true,
  fontFamily: '',
  fontTeam: 'Replica Bold',
  fontUI: 'dinnextw1g',
  playerNameColor: '#e8d59b',
  sponsors: [],
  sponsorHoldSeconds: 5,
  sponsorAnimation: true,
  showSponsors: true,
  leftTeam: {
    name: 'VARREL',
    shortTag: 'VAR',
    side: 'DEF',
    color: '#2ee6c5',
    logo: null,
    players: [
      { name: 'ZEXY', agent: 'RAZE', locked: false, active: false },
      { name: 'XUNA', agent: 'FADE', locked: false, active: false },
      { name: 'C1NDER', agent: 'OMEN', locked: false, active: false },
      { name: 'FOXY9', agent: 'VIPER', locked: false, active: false },
      { name: 'DONZMLP', agent: 'SAGE', locked: false, active: false },
    ],
  },
  rightTeam: {
    name: 'PAPER REX',
    shortTag: 'PRX',
    side: 'ATK',
    color: '#ff4655',
    logo: null,
    players: [
      { name: 'INVY', agent: 'FADE', locked: false, active: false },
      { name: 'SOMETHING', agent: 'WAYLAY', locked: false, active: false },
      { name: 'D4V41', agent: 'VIPER', locked: false, active: false },
      { name: 'FORSAKEN', agent: 'OMEN', locked: false, active: false },
      { name: 'JINGGG', agent: 'RAZE', locked: false, active: false },
    ],
  },
  phaseLabel: 'AGENT SELECT',
  mapName: 'SPLIT',
  bestOf: 5,
  seriesA: 0,
  seriesB: 0,
  timer: { total: 30, remaining: 30, running: false },
  activeSlot: null,
  preventDuplicate: true,
  flashSlots: { left: [], right: [] },
  previewBg: 'dark',
  revealNonce: 0,
};

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = { ...DEFAULT_AS_STATE, ...JSON.parse(raw) };
      if (parsed.isVisible && parsed.dataState === 'closed') parsed.dataState = 'open';
      if (!parsed.isVisible && parsed.dataState === 'open') parsed.dataState = 'hidden';
      return parsed;
    }
  } catch (e) { /* ignore */ }
  return { ...DEFAULT_AS_STATE };
}

function save(s) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
}

export function useAgentSelectState() {
  const [state, setState] = useState(load);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) setState(load());
    };
    const bc = new BroadcastChannel(CHANNEL);
    bc.onmessage = () => setState(load());
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      bc.close();
    };
  }, []);

  const update = useCallback((patch) => {
    setState((prev) => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      save(next);
      try {
        const bc = new BroadcastChannel(CHANNEL);
        bc.postMessage('update');
        bc.close();
      } catch (e) { /* ignore */ }
      return next;
    });
  }, []);

  return [state, update];
}
