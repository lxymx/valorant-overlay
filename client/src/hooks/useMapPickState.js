import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_MAP_PICK, DEFAULT_MAP_PICK_BO5 } from '../data/mapPickDefault';

const STORAGE_KEY = 'mp-state';
const CHANNEL = 'mp-state';
const API_URL = '/api/map-pick-state';
const CLIENT_ID = `mp-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;

function normalizeTeam(team, fallback) {
  const base = { ...fallback, ...(team || {}) };
  base.tag = String(base.tag || fallback.tag).toUpperCase().slice(0, 4);
  base.logo = base.logo || '';
  return base;
}

export function formatCounts(seriesFormat) {
  return seriesFormat === 'bo5' ? { bans: 2, maps: 5 } : { bans: 4, maps: 3 };
}

export function normalizeMapPick(parsed) {
  const seriesFormat = parsed?.seriesFormat === 'bo5' ? 'bo5' : 'bo3';
  const def = seriesFormat === 'bo5' ? DEFAULT_MAP_PICK_BO5 : DEFAULT_MAP_PICK;
  const counts = formatCounts(seriesFormat);
  const next = { ...def, ...(parsed || {}), seriesFormat };
  next.accent = /^#[0-9a-fA-F]{6}$/.test(next.accent || '') ? next.accent : def.accent;
  next.accent2 = /^#[0-9a-fA-F]{6}$/.test(next.accent2 || '') ? next.accent2 : def.accent2;
  next.subtitle = String(next.subtitle || def.subtitle).toUpperCase();
  next.showBackground = next.showBackground !== false;
  next.team1 = normalizeTeam(next.team1, def.team1);
  next.team2 = normalizeTeam(next.team2, def.team2);
  const bans = Array.isArray(next.bans) ? next.bans : [];
  next.bans = Array.from({ length: counts.bans }, (_, i) => ({
    team: bans[i]?.team === 'team2' ? 'team2' : 'team1',
    map: String(bans[i]?.map || def.bans[i].map).toUpperCase(),
  }));
  const maps = Array.isArray(next.maps) ? next.maps : [];
  next.maps = Array.from({ length: counts.maps }, (_, i) => {
    const base = def.maps[i] || DEFAULT_MAP_PICK.maps[2];
    const src = maps[i] || base;
    const pick = src.pick === 'decider' ? 'decider' : src.pick === 'team2' ? 'team2' : 'team1';
    return {
      map: String(src.map || base.map).toUpperCase(),
      def: src.def === 'team2' ? 'team2' : 'team1',
      pick,
      finished: src.finished === true,
      score1: String(src.score1 ?? ''),
      score2: String(src.score2 ?? ''),
      winner: src.winner === 'team2' ? 'team2' : 'team1',
    };
  });
  next.animationTrigger = Number(next.animationTrigger) || 0;
  next.introDelayMs = Math.max(0, Math.min(10000, Number(next.introDelayMs) || 0));
  next.mpRev = Number(next.mpRev) || 0;
  return next;
}

export function setSeriesFormat(prev, seriesFormat) {
  const nextFormat = seriesFormat === 'bo5' ? 'bo5' : 'bo3';
  const next = normalizeMapPick({ ...prev, seriesFormat: nextFormat });
  const bo5 = nextFormat === 'bo5';
  const existingMaps = Array.isArray(prev?.maps) ? prev.maps : [];
  const existingBans = Array.isArray(prev?.bans) ? prev.bans : [];
  if (bo5) {
    next.bans = existingBans.slice(0, 2).map((b, i) => ({ ...next.bans[i], ...b }));
    next.maps = Array.from({ length: 5 }, (_, i) => {
      if (i === 4) {
        return {
          map: existingMaps[4]?.map || 'ICEBOX',
          def: existingMaps[4]?.def === 'team2' ? 'team2' : 'team1',
          pick: 'decider',
          finished: existingMaps[4]?.finished === true,
          score1: String(existingMaps[4]?.score1 ?? ''),
          score2: String(existingMaps[4]?.score2 ?? ''),
          winner: existingMaps[4]?.winner === 'team2' ? 'team2' : 'team1',
        };
      }
      if (i < 3) return next.maps[i];
      return {
        map: DEFAULT_MAP_PICK_BO5.maps[i].map,
        def: DEFAULT_MAP_PICK_BO5.maps[i].def,
        pick: DEFAULT_MAP_PICK_BO5.maps[i].pick,
        finished: DEFAULT_MAP_PICK_BO5.maps[i].finished,
        score1: DEFAULT_MAP_PICK_BO5.maps[i].score1,
        score2: DEFAULT_MAP_PICK_BO5.maps[i].score2,
        winner: DEFAULT_MAP_PICK_BO5.maps[i].winner,
      };
    });
  } else {
    next.bans = Array.from({ length: 4 }, (_, i) => (existingBans[i] ? { ...existingBans[i] } : next.bans[i]));
    next.maps = next.maps.slice(0, 3);
  }
  return next;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeMapPick(JSON.parse(raw));
  } catch (e) { /* ignore */ }
  return normalizeMapPick(null);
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

export function useMapPickState() {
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
      if (!data || !data.team1 || !data.team2) return;
      if (data._from === CLIENT_ID) return;
      if (Date.now() < ignoreRemoteUntil) return;
      const { _from, ...rest } = data;
      const remoteRev = Number(rest.mpRev) || 0;
      const currentRev = Number(stateRef.current.mpRev) || 0;
      if (remoteRev && remoteRev <= currentRev) return;
      const next = normalizeMapPick(rest);
      save(next);
      setState(next);
    };
    return () => { try { es.close(); } catch (e) { /* ignore */ } };
  }, []);

  const update = useCallback((patch) => {
    setState((prev) => {
      const merged = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      const next = normalizeMapPick(merged);
      next.mpRev = Date.now();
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

  const persistTimerRef = useRef(null);

  const debouncedUpdate = useCallback((patch) => {
    setState((prev) => {
      const merged = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      const next = normalizeMapPick(merged);
      next.mpRev = Date.now();
      ignoreRemoteUntil = Date.now() + 1000;
      if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
      persistTimerRef.current = setTimeout(() => {
        save(next);
        try {
          const bc = new BroadcastChannel(CHANNEL);
          bc.postMessage('update');
          bc.close();
        } catch (e) { /* ignore */ }
        pushRemote(next);
      }, 130);
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
    };
  }, []);

  const reset = useCallback(() => {
    update((prev) => ({
      ...(prev.seriesFormat === 'bo5' ? DEFAULT_MAP_PICK_BO5 : DEFAULT_MAP_PICK),
      seriesFormat: prev.seriesFormat === 'bo5' ? 'bo5' : 'bo3',
      mpRev: Date.now(),
    }));
  }, [update]);

  return [state, update, reset, debouncedUpdate];
}