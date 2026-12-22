import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'as-state';
const CHANNEL = 'as-state';
const API_URL = '/api/agent-select-state';
const CLIENT_ID = `as-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;

export const DEFAULT_AS_STATE = {
  dataState: 'closed',
  animation: true,
  isVisible: true,
  fontFamily: '',
  fontTeam: 'Replica Bold',
  fontUI: 'dinnextw1g',
  playerNameColor: '#e8d59b',
  cardTint: '',
  sponsors: [],
  sponsorHoldSeconds: 5,
  sponsorFadeInMs: 150,
  sponsorFadeOutMs: 800,
  sponsorGapMs: 150,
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
  asRev: 0,
};

function normalize(parsed) {
  const next = { ...DEFAULT_AS_STATE, ...parsed };
  if (next.isVisible && next.dataState === 'closed') next.dataState = 'open';
  if (!next.isVisible && next.dataState === 'open') next.dataState = 'hidden';
  return next;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) { /* ignore */ }
  return { ...DEFAULT_AS_STATE };
}

function save(s) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
}

// ---- shared backend (source of truth for OBS Browser Source) ----
let pushTimer = null;
let pushPayload = null;
// While the operator is editing here, ignore stale backend snapshots.
let ignoreRemoteUntil = 0;

function pushRemote(next) {
  pushPayload = next;
  if (pushTimer) return;
  pushTimer = setTimeout(() => {
    const body = pushPayload;
    pushTimer = null;
    pushPayload = null;
    if (!body) return;
    fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-client-id': CLIENT_ID },
      body: JSON.stringify(body),
    }).catch(() => { /* backend not available (static build) */ });
  }, 120);
}

export function useAgentSelectState() {
  const [state, setState] = useState(load);
  const stateRef = useRef(state);
  stateRef.current = state;

  const applyRemote = useCallback((remote) => {
    if (!remote || typeof remote !== 'object') return;
    if (!remote.leftTeam || !remote.rightTeam) return;
    const { _from, ...rest } = remote;
    if (_from && _from === CLIENT_ID) return;
    const currentRev = Number(stateRef.current.asRev) || 0;
    const remoteRev = Number(rest.asRev) || 0;
    if (remoteRev && remoteRev <= currentRev) return;
    const next = normalize(rest);
    save(next);
    setState(next);
    try {
      const bc = new BroadcastChannel(CHANNEL);
      bc.postMessage('update');
      bc.close();
    } catch (e) { /* ignore */ }
  }, []);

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

  // Live push from the shared backend server (SSE).
  useEffect(() => {
    if (typeof EventSource === 'undefined') return undefined;
    let es;
    try { es = new EventSource(API_URL); } catch (e) { return undefined; }
    es.onmessage = (ev) => {
      let data = null;
      try { data = JSON.parse(ev.data); } catch (e) { return; }
      if (!data || !data.leftTeam) return;
      if (data._from === CLIENT_ID) return;
      if (Date.now() < ignoreRemoteUntil) return;
      applyRemote(data);
    };
    return () => { try { es.close(); } catch (e) { /* ignore */ } };
  }, [applyRemote]);

  const update = useCallback((patch) => {
    setState((prev) => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      next.asRev = Date.now();
      ignoreRemoteUntil = Date.now() + 1000;
      save(next);
      try {
        const bc = new BroadcastChannel(CHANNEL);
        bc.postMessage('update');
        bc.close();
      } catch (e) { /* ignore */ }
      pushRemote(next);
      return next;
    });
  }, []);

  return [state, update];
}
