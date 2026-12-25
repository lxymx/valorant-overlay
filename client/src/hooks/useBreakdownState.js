import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_BREAKDOWN, ROUND_CONDITIONS } from '../data/breakdownDefault';

const STORAGE_KEY = 'bd-state';
const CHANNEL = 'bd-state';
const API_URL = '/api/breakdown-state';
const CLIENT_ID = `bd-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
const CONDITION_IDS = new Set(ROUND_CONDITIONS.map((c) => c.id));

function normalizeTeam(team, fallback) {
  const base = { ...fallback, ...(team || {}) };
  const players = Array.isArray(base.players) ? base.players : [];
  base.players = Array.from({ length: 5 }, (_, i) => ({
    name: '',
    agent: '',
    kda: '',
    acs: '',
    firstKills: '',
    ...(players[i] || {}),
  }));
  base.mvpIndex = Math.max(0, Math.min(4, Number(base.mvpIndex) || 0));
  base.status = String(base.status || fallback.status).toUpperCase() === 'LOSS' ? 'LOSS' : 'WIN';
  base.tag = String(base.tag || fallback.tag).toUpperCase().slice(0, 4);
  base.score = Math.max(0, Number(base.score) || 0);
  base.logo = base.logo || '';
  return base;
}

export function normalizeBreakdown(parsed) {
  const next = { ...DEFAULT_BREAKDOWN, ...(parsed || {}) };
  next.accent = /^#[0-9a-fA-F]{6}$/.test(next.accent || '') ? next.accent : DEFAULT_BREAKDOWN.accent;
  next.accent2 = /^#[0-9a-fA-F]{6}$/.test(next.accent2 || '') ? next.accent2 : DEFAULT_BREAKDOWN.accent2;
  next.statIconColor = /^#[0-9a-fA-F]{6}$/.test(next.statIconColor || '') ? next.statIconColor : DEFAULT_BREAKDOWN.statIconColor;
  next.timelineLineColor = /^#[0-9a-fA-F]{6}$/.test(next.timelineLineColor || '') ? next.timelineLineColor : DEFAULT_BREAKDOWN.timelineLineColor;
  next.accentTexture = typeof next.accentTexture === 'string' ? next.accentTexture.trim() : '';
  next.showBackground = next.showBackground !== false;
  next.mapName = String(next.mapName || DEFAULT_BREAKDOWN.mapName).toUpperCase();
  next.mapImage = next.mapImage || DEFAULT_BREAKDOWN.mapImage;
  next.centerLogo = next.centerLogo || '';
  next.brandingLogo = next.brandingLogo || '';
  next.leftTeam = normalizeTeam(next.leftTeam, DEFAULT_BREAKDOWN.leftTeam);
  next.rightTeam = normalizeTeam(next.rightTeam, DEFAULT_BREAKDOWN.rightTeam);
  const ms = next.mapStats || {};
  next.mapStats = {
    left: { ...DEFAULT_BREAKDOWN.mapStats.left, ...(ms.left || {}) },
    right: { ...DEFAULT_BREAKDOWN.mapStats.right, ...(ms.right || {}) },
  };
  next.rounds = Array.isArray(next.rounds)
    ? next.rounds.map((r) => ({
      winner: r && r.winner === 'right' ? 'right' : 'left',
      condition: r && CONDITION_IDS.has(r.condition) ? r.condition : 'elimination',
    }))
    : [];
  next.bdRev = Number(next.bdRev) || 0;
  return next;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeBreakdown(JSON.parse(raw));
  } catch (e) { /* ignore */ }
  return normalizeBreakdown(null);
}

function save(s) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
}

let pushTimer = null;
let pushPayload = null;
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

export function useBreakdownState() {
  const [state, setState] = useState(load);
  const stateRef = useRef(state);
  stateRef.current = state;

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
      const { _from, ...rest } = data;
      const remoteRev = Number(rest.bdRev) || 0;
      const currentRev = Number(stateRef.current.bdRev) || 0;
      if (remoteRev && remoteRev <= currentRev) return;
      const next = normalizeBreakdown(rest);
      save(next);
      setState(next);
    };
    return () => { try { es.close(); } catch (e) { /* ignore */ } };
  }, []);

  const update = useCallback((patch) => {
    setState((prev) => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      next.bdRev = Date.now();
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

  const reset = useCallback(() => {
    update(() => ({ ...DEFAULT_BREAKDOWN, bdRev: Date.now() }));
  }, [update]);

  return [state, update, reset];
}
