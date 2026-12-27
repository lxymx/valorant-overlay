import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_MAP_BAN,
  MB_COLUMN_COUNT,
  MB_MAP_OPTIONS,
} from '../data/mapBanDefault';

const CHANNEL = 'mb-state';
const API_URL = '/api/mapban-state';
const CLIENT_ID = `mb-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;

function normalizeTeam(team, fallback) {
  const base = { ...fallback, ...(team || {}) };
  base.tag = String(base.tag || fallback.tag).toUpperCase().slice(0, 4);
  return base;
}

function defaultAction(type) {
  if (type === 'veto') return 'VETO MAP';
  if (type === 'select') return 'SELECT MAP';
  return 'MAP';
}

function normalizeColumn(col, fallback) {
  const rawMap = String(col?.map ?? fallback.map ?? '').trim().toUpperCase();
  const map = rawMap === '' ? '' : (MB_MAP_OPTIONS.includes(rawMap) ? rawMap : fallback.map);
  const type = col?.type === 'select' || col?.type === 'decider' || col?.type === 'veto'
    ? col.type
    : fallback.type;
  const team = col?.team === 'team2' ? 'team2' : 'team1';
  const side = String(col?.side || fallback.side || 'ATTACK').toUpperCase() === 'DEFENSE' ? 'DEFENSE' : 'ATTACK';
  const action = String(col?.action ?? fallback.action ?? defaultAction(type)).toUpperCase().slice(0, 24);
  const pickLabel = String(col?.pickLabel ?? fallback.pickLabel ?? '').toUpperCase().slice(0, 24);
  const mapImage = typeof col?.mapImage === 'string' ? col.mapImage : '';
  return { map, mapImage, type, action, team, side, pickLabel };
}

export function normalizeMapBan(parsed) {
  const next = { ...DEFAULT_MAP_BAN, ...(parsed || {}) };
  next.team1 = normalizeTeam(next.team1, DEFAULT_MAP_BAN.team1);
  next.team2 = normalizeTeam(next.team2, DEFAULT_MAP_BAN.team2);
  next.accent = /^#[0-9a-fA-F]{6}$/.test(next.accent || '') ? next.accent : DEFAULT_MAP_BAN.accent;
  next.backgroundImage = typeof next.backgroundImage === 'string' ? next.backgroundImage : '';
  const rawSponsors = Array.isArray(next.sponsorLogos) ? next.sponsorLogos : [];
  const legacySponsor = typeof next.sponsorLogo === 'string' ? next.sponsorLogo : '';
  const sponsorSource = rawSponsors.length ? rawSponsors : (legacySponsor ? [{ id: 'sponsor-legacy', src: legacySponsor }] : []);
  next.sponsorLogos = sponsorSource.map((item, i) => ({
    id: typeof item?.id === 'string' && item.id ? item.id : `sponsor-${i + 1}`,
    src: typeof item?.src === 'string' ? item.src : '',
  }));
  delete next.sponsorLogo;
  const sponsorInterval = Number(next.sponsorIntervalSec);
  next.sponsorIntervalSec = Number.isFinite(sponsorInterval) && sponsorInterval > 0
    ? Math.min(600, Math.max(0.5, sponsorInterval))
    : 4;
  const cols = Array.isArray(next.columns) ? next.columns : [];
  next.columns = Array.from({ length: MB_COLUMN_COUNT }, (_, i) => (
    normalizeColumn(cols[i], DEFAULT_MAP_BAN.columns[i])
  ));
  next.animationTrigger = Number(next.animationTrigger) || 0;
  next.introDelayMs = Math.max(0, Math.min(10000, Number(next.introDelayMs) || 0));
  next.mbRev = Number(next.mbRev) || 0;
  return next;
}

let ignoreRemoteUntil = 0;

function pushRemote(next) {
  fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-client-id': CLIENT_ID },
    body: JSON.stringify(next),
  }).catch(() => { /* backend not available */ });
}

export function useMapBanState() {
  const [state, setState] = useState(() => normalizeMapBan(null));
  const [hydrated, setHydrated] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let cancelled = false;
    fetch(API_URL)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data && typeof data === 'object' && Object.keys(data).length) {
          setState(normalizeMapBan(data));
        }
      })
      .catch(() => { /* backend not available */ })
      .finally(() => { if (!cancelled) setHydrated(true); });
    return () => { cancelled = true; };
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
      const remoteRev = Number(rest.mbRev) || 0;
      const currentRev = Number(stateRef.current.mbRev) || 0;
      if (remoteRev && remoteRev <= currentRev) return;
      setState(normalizeMapBan(rest));
    };
    return () => { try { es.close(); } catch (e) { /* ignore */ } };
  }, []);

  const update = useCallback((patch) => {
    setState((prev) => {
      const merged = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      const next = normalizeMapBan(merged);
      next.mbRev = Date.now();
      ignoreRemoteUntil = Date.now() + 1000;
      try {
        const bc = new BroadcastChannel(CHANNEL);
        bc.postMessage('update');
        bc.close();
      } catch (e) { /* ignore */ }
      pushRemote(next);
      return next;
    });
  }, []);

  const debouncedUpdate = useCallback((patch) => {
    setState((prev) => {
      const merged = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      const next = normalizeMapBan(merged);
      next.mbRev = Date.now();
      ignoreRemoteUntil = Date.now() + 1000;
      pushRemote(next);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    update((prev) => ({
      ...DEFAULT_MAP_BAN,
      animationTrigger: (Number(prev.animationTrigger) || 0) + 1,
      mbRev: Date.now(),
    }));
  }, [update]);

  return [state, update, reset, debouncedUpdate, hydrated];
}
