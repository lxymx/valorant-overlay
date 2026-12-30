import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SKIRMISH } from '../data/skirmishDefault';

const CHANNEL = 'sk-state';
const API_URL = '/api/skirmish-state';
const CLIENT_ID = `sk-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;

function clampInt(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function cleanSide(value, fallback) {
  const raw = String(value || '').toUpperCase();
  if (raw === 'ATK' || raw === 'ATTACK') return 'ATK';
  if (raw === 'DEF' || raw === 'DEFENSE') return 'DEF';
  return fallback;
}

function cleanMap(value, fallback) {
  const raw = String(value ?? fallback ?? '').trim().toUpperCase().slice(0, 20);
  return raw;
}

function clampNum(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function normalizeSponsors(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 30).map((s, i) => ({
    id: String(s?.id || `sponsor-${i + 1}`),
    url: String(s?.url ?? ''),
    enabled: s?.enabled !== false,
  }));
}

function normalizePlayers(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 5).map((p, i) => ({
    id: String(p?.id || `player-${i + 1}`),
    name: String(p?.name ?? '').slice(0, 24),
    agent: String(p?.agent ?? '').trim().toUpperCase().slice(0, 24),
    hp: clampInt(p?.hp, 0, 100, 100),
    weapon: String(p?.weapon ?? 'VANDAL').trim().toUpperCase().slice(0, 16),
    cameraUrl: String(p?.cameraUrl ?? '').slice(0, 500),
    showCamera: p?.showCamera !== false,
  }));
}

function normalizeTeam(team, fallback) {
  const base = { ...fallback, ...(team || {}) };
  const tag = String(base.tag || fallback.tag || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
  return {
    name: String(base.name ?? fallback.name).slice(0, 32),
    tag: tag || fallback.tag,
    region: String(base.region ?? fallback.region).slice(0, 24),
    logo: typeof base.logo === 'string' ? base.logo.trim() : '',
    side: cleanSide(base.side, fallback.side),
    score: clampInt(base.score, 0, 99, fallback.score),
    pips: clampInt(base.pips, 0, 3, fallback.pips),
    players: normalizePlayers(base.players),
  };
}

export function normalizeSkirmish(parsed) {
  const next = { ...DEFAULT_SKIRMISH, ...(parsed || {}) };
  next.team1 = normalizeTeam(next.team1, DEFAULT_SKIRMISH.team1);
  next.team2 = normalizeTeam(next.team2, DEFAULT_SKIRMISH.team2);
  next.round = clampInt(next.round, 1, 99, DEFAULT_SKIRMISH.round);
  const timerBase = clampInt(next.timerBase, 1, 5999, DEFAULT_SKIRMISH.timerBase);
  next.timerBase = timerBase;
  next.timerSeconds = clampInt(next.timerSeconds, 0, 5999, DEFAULT_SKIRMISH.timerSeconds);
  next.timerRunning = next.timerRunning === true;
  next.timerEndsAt = Number.isFinite(Number(next.timerEndsAt)) ? Number(next.timerEndsAt) : 0;
  next.spikePlanted = next.spikePlanted === true;
  next.overtime = next.overtime === true;
  next.currentMap = cleanMap(next.currentMap, DEFAULT_SKIRMISH.currentMap);
  next.nextMap = cleanMap(next.nextMap, DEFAULT_SKIRMISH.nextMap);
  next.deciderMap = cleanMap(next.deciderMap, DEFAULT_SKIRMISH.deciderMap);
  next.stage = String(next.stage ?? '').slice(0, 80);
  let sponsors = normalizeSponsors(next.sponsors);
  const legacyLogo = typeof next.sponsorLogo === 'string' ? next.sponsorLogo.trim() : '';
  if (sponsors.length === 0 && legacyLogo) {
    sponsors = [{ id: 'sponsor-1', url: legacyLogo, enabled: true }];
  }
  next.sponsors = sponsors;
  const rawDuration = Number(next.sponsorDuration);
  const rawGap = Number(next.sponsorGap);
  const durationSec = Number.isFinite(rawDuration) && rawDuration > 0
    ? (rawDuration > 600 ? rawDuration / 1000 : rawDuration)
    : DEFAULT_SKIRMISH.sponsorDuration;
  const gapSec = Number.isFinite(rawGap) && rawGap >= 0
    ? (rawGap > 600 ? rawGap / 1000 : rawGap)
    : DEFAULT_SKIRMISH.sponsorGap;
  next.sponsorDuration = clampNum(durationSec, 0.5, 600, DEFAULT_SKIRMISH.sponsorDuration);
  next.sponsorGap = clampNum(gapSec, 0, 600, DEFAULT_SKIRMISH.sponsorGap);
  next.showSponsors = next.showSponsors !== false;
  next.cleanFeed = next.cleanFeed === true;
  next.roundWinWidth = DEFAULT_SKIRMISH.roundWinWidth;
  next.roundWinHeight = DEFAULT_SKIRMISH.roundWinHeight;
  next.roundWinBackdrop = next.roundWinBackdrop !== false;
  next.roundWinBackdropOpacity = clampNum(next.roundWinBackdropOpacity, 0, 100, DEFAULT_SKIRMISH.roundWinBackdropOpacity);
  next.roundWinBackdropBlur = clampNum(next.roundWinBackdropBlur, 0, 24, DEFAULT_SKIRMISH.roundWinBackdropBlur);
  next.roundWinBackdropImage = typeof next.roundWinBackdropImage === 'string' ? next.roundWinBackdropImage.trim() : '';
  next.roundWinDuration = clampNum(next.roundWinDuration, 2, 30, DEFAULT_SKIRMISH.roundWinDuration);
  next.roundWinLogo = typeof next.roundWinLogo === 'string' ? next.roundWinLogo.trim() : '';
  next.roundWinVctLogoSize = DEFAULT_SKIRMISH.roundWinVctLogoSize;
  next.roundWinFontSize = DEFAULT_SKIRMISH.roundWinFontSize;
  next.roundWinTagLogoSize = DEFAULT_SKIRMISH.roundWinTagLogoSize;
  next.roundWinTagFontSize = DEFAULT_SKIRMISH.roundWinTagFontSize;
  const firstEnabled = sponsors.find((s) => s.enabled && s.url);
  next.sponsorLogo = firstEnabled ? firstEnabled.url : '';
  next.skRev = Number(next.skRev) || 0;
  return next;
}

let ignoreRemoteUntil = 0;

function pushRemote(next) {
  fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-client-id': CLIENT_ID },
    body: JSON.stringify(next),
  }).catch(() => {});
}

export function useSkirmishState() {
  const [state, setState] = useState(() => normalizeSkirmish(null));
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
          setState(normalizeSkirmish(data));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof EventSource === 'undefined') return undefined;
    let es;
    try {
      es = new EventSource(API_URL);
    } catch (e) {
      return undefined;
    }
    es.onmessage = (ev) => {
      let data = null;
      try {
        data = JSON.parse(ev.data);
      } catch (e) {
        return;
      }
      if (!data || !data.team1 || !data.team2) return;
      if (data._from === CLIENT_ID) return;
      if (Date.now() < ignoreRemoteUntil) return;
      const { _from, ...rest } = data;
      const remoteRev = Number(rest.skRev) || 0;
      const currentRev = Number(stateRef.current.skRev) || 0;
      if (remoteRev && remoteRev <= currentRev) return;
      setState(normalizeSkirmish(rest));
    };
    return () => {
      try {
        es.close();
      } catch (e) {
        // ignore
      }
    };
  }, []);

  const update = useCallback((patch) => {
    setState((prev) => {
      const merged = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      const next = normalizeSkirmish(merged);
      next.skRev = Math.max(Date.now(), (Number(prev.skRev) || 0) + 1);
      ignoreRemoteUntil = Date.now() + 1000;
      try {
        const bc = new BroadcastChannel(CHANNEL);
        bc.postMessage('update');
        bc.close();
      } catch (e) {
        // ignore
      }
      pushRemote(next);
      return next;
    });
  }, []);

  const debouncedUpdate = useCallback((patch) => {
    setState((prev) => {
      const merged = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      const next = normalizeSkirmish(merged);
      next.skRev = Math.max(Date.now(), (Number(prev.skRev) || 0) + 1);
      ignoreRemoteUntil = Date.now() + 1000;
      pushRemote(next);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    update({
      ...DEFAULT_SKIRMISH,
      team1: { ...DEFAULT_SKIRMISH.team1 },
      team2: { ...DEFAULT_SKIRMISH.team2 },
      skRev: Date.now(),
    });
  }, [update]);

  return [state, update, reset, debouncedUpdate, hydrated];
}
