import { useEffect, useMemo, useRef, useState } from 'react';
import { useAgentSelectState } from '../hooks/useAgentSelectState';
import { agentIconSrc } from '../agentPortraits';
import OverlayAgentSelect from './OverlayAgentSelect';
import '../control-agent-select.css';

const ROLES = ['Duelist', 'Initiator', 'Controller', 'Sentinel'];
const AGENT_LIST = [
  { name: 'Jett', role: 'Duelist' }, { name: 'Reyna', role: 'Duelist' }, { name: 'Raze', role: 'Duelist' }, { name: 'Phoenix', role: 'Duelist' }, { name: 'Yoru', role: 'Duelist' }, { name: 'Neon', role: 'Duelist' }, { name: 'Iso', role: 'Duelist' }, { name: 'Waylay', role: 'Duelist' }, { name: 'Hush', role: 'Duelist' },
  { name: 'Sova', role: 'Initiator' }, { name: 'Breach', role: 'Initiator' }, { name: 'Skye', role: 'Initiator' }, { name: 'KAY/O', role: 'Initiator' }, { name: 'Fade', role: 'Initiator' }, { name: 'Gekko', role: 'Initiator' }, { name: 'Tejo', role: 'Initiator' },
  { name: 'Omen', role: 'Controller' }, { name: 'Brimstone', role: 'Controller' }, { name: 'Viper', role: 'Controller' }, { name: 'Astra', role: 'Controller' }, { name: 'Harbor', role: 'Controller' }, { name: 'Clove', role: 'Controller' },
  { name: 'Killjoy', role: 'Sentinel' }, { name: 'Cypher', role: 'Sentinel' }, { name: 'Sage', role: 'Sentinel' }, { name: 'Chamber', role: 'Sentinel' }, { name: 'Deadlock', role: 'Sentinel' }, { name: 'Vyse', role: 'Sentinel' },
];

function fileToSponsorDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const maxW = 360;
        const maxH = 120;
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/webp', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ControlAgentSelect() {
  const [state, update] = useAgentSelectState();
  const [fonts, setFonts] = useState([]);
  const [maps, setMaps] = useState([]);
  const [roleFilter, setRoleFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [pickerSide, setPickerSide] = useState('left');
  const [pickerIndex, setPickerIndex] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [nameColorDraft, setNameColorDraft] = useState(state.playerNameColor || '#e8d59b');
  const [previewScale, setPreviewScale] = useState(0.4);
  const previewRef = useRef(null);

  useEffect(() => {
    setNameColorDraft(state.playerNameColor || '#e8d59b');
  }, [state.playerNameColor]);

  useEffect(() => {
    fetch('/fonts/manifest.json').then((r) => r.json()).then(setFonts).catch(() => setFonts([]));
    fetch('/maps/manifest.json').then((r) => r.json()).then(setMaps).catch(() => setMaps([]));
  }, []);

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width || 0;
      if (w > 0) setPreviewScale(w / 1920);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // timer countdown
  useEffect(() => {
    if (!state.timer.running) return undefined;
    const id = setInterval(() => {
      update((prev) => {
        const rem = Math.max(0, prev.timer.remaining - 1);
        if (rem > 0) return { ...prev, timer: { ...prev.timer, remaining: rem } };
        // Timer ends: lock every player that already has an agent.
        const lockFilled = (team) => ({
          ...team,
          players: team.players.map((pl) => (pl.agent && !pl.locked ? { ...pl, locked: true } : pl)),
        });
        return {
          ...prev,
          timer: { ...prev.timer, remaining: 0, running: false },
          leftTeam: lockFilled(prev.leftTeam),
          rightTeam: lockFilled(prev.rightTeam),
        };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [state.timer.running, update]);

  // All players locked: end the timer.
  const allLocked = [...state.leftTeam.players, ...state.rightTeam.players].every((pl) => pl.locked === true || pl.locked === 'true');
  useEffect(() => {
    if (!allLocked) return;
    update((p) => (p.timer.running ? { ...p, timer: { ...p.timer, running: false } } : p));
  }, [allLocked, update]);

  const setPlayerField = (side, index, field, value) => {
    update((p) => {
      const key = side === 'left' ? 'leftTeam' : 'rightTeam';
      const team = { ...p[key] };
      const players = team.players.map((pl, i) => {
        if (i !== index) return pl;
        const next = { ...pl, [field]: value };
        if (field === 'agent' && !value) next.locked = false;
        return next;
      });
      return { ...p, [key]: { ...team, players } };
    });
  };

  const setActive = (side, index) => {
    update((p) => ({
      ...p,
      activeSlot: { side, index },
      leftTeam: { ...p.leftTeam, players: p.leftTeam.players.map((pl, i) => ({ ...pl, active: side === 'left' && i === index })) },
      rightTeam: { ...p.rightTeam, players: p.rightTeam.players.map((pl, i) => ({ ...pl, active: side === 'right' && i === index })) },
    }));
  };

  const selectTarget = (side, index) => {
    setPickerSide(side);
    setPickerIndex(index);
    setActive(side, index);
  };

  const lockSlot = (side, index, locked) => {
    update((p) => {
      const key = side === 'left' ? 'leftTeam' : 'rightTeam';
      const team = p[key];
      const player = team?.players?.[index];
      if (locked && !player?.agent) return p;
      return {
        ...p,
        [key]: {
          ...team,
          players: team.players.map((pl, i) => (i === index ? { ...pl, locked } : pl)),
        },
      };
    });
  };

  const lockAll = (locked) => {
    update((p) => ({
      ...p,
      leftTeam: { ...p.leftTeam, players: p.leftTeam.players.map((pl) => ({ ...pl, locked })) },
      rightTeam: { ...p.rightTeam, players: p.rightTeam.players.map((pl) => ({ ...pl, locked })) },
    }));
  };

  const clearSlot = (side, index) => {
    update((p) => {
      const key = side === 'left' ? 'leftTeam' : 'rightTeam';
      const team = { ...p[key] };
      const players = team.players.map((pl, i) => (i === index ? { name: '', agent: '', locked: false, active: false } : pl));
      return { ...p, [key]: { ...team, players } };
    });
  };

  const resetDraft = () => {
    update((p) => ({
      ...p,
      leftTeam: { ...p.leftTeam, players: p.leftTeam.players.map((pl) => ({ ...pl, agent: '', locked: false, active: false })) },
      rightTeam: { ...p.rightTeam, players: p.rightTeam.players.map((pl) => ({ ...pl, agent: '', locked: false, active: false })) },
    }));
  };

  const requestReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 2500);
      return;
    }
    resetDraft();
    setConfirmReset(false);
  };

  const swapSides = () => update((p) => ({
    ...p,
    seriesA: p.seriesB,
    seriesB: p.seriesA,
    leftTeam: {
      ...p.leftTeam,
      name: p.rightTeam.name,
      shortTag: p.rightTeam.shortTag,
      logo: p.rightTeam.logo,
      stats: p.rightTeam.stats,
      players: p.rightTeam.players,
    },
    rightTeam: {
      ...p.rightTeam,
      name: p.leftTeam.name,
      shortTag: p.leftTeam.shortTag,
      logo: p.leftTeam.logo,
      stats: p.leftTeam.stats,
      players: p.leftTeam.players,
    },
  }));

  const bestOf = [3, 5, 7].includes(Number(state.bestOf)) ? Number(state.bestOf) : 5;
  const maxWins = Math.ceil(bestOf / 2);

  const changeBestOf = (value) => {
    const nextBestOf = Number(value);
    const nextMaxWins = Math.ceil(nextBestOf / 2);
    update((p) => ({
      ...p,
      bestOf: nextBestOf,
      seriesA: Math.min(Number(p.seriesA) || 0, nextMaxWins),
      seriesB: Math.min(Number(p.seriesB) || 0, nextMaxWins),
    }));
  };

  const getScore = (side) => Math.max(0, Math.min(maxWins, Number(side === 'left' ? state.seriesA : state.seriesB) || 0));

  const stepScore = (side, delta) => {
    const key = side === 'left' ? 'seriesA' : 'seriesB';
    update((p) => {
      const current = Math.max(0, Math.min(maxWins, Number(p[key]) || 0));
      return { ...p, [key]: Math.max(0, Math.min(maxWins, current + delta)) };
    });
  };

  const currentTeam = pickerSide === 'left' ? state.leftTeam : state.rightTeam;
  const currentPlayer = currentTeam.players[pickerIndex] || { name: '', agent: '' };
  const currentAgentUpper = String(currentPlayer.agent || '').toUpperCase();

  const usedAgents = useMemo(() => {
    const set = new Set();
    state.leftTeam.players.forEach((pl, i) => {
      if (!(pickerSide === 'left' && i === pickerIndex) && pl.agent) set.add(String(pl.agent).toUpperCase());
    });
    state.rightTeam.players.forEach((pl, i) => {
      if (!(pickerSide === 'right' && i === pickerIndex) && pl.agent) set.add(String(pl.agent).toUpperCase());
    });
    return set;
  }, [state.leftTeam.players, state.rightTeam.players, pickerSide, pickerIndex]);

  const pickAgent = (agentName) => {
    const side = pickerSide;
    const index = pickerIndex;
    const team = side === 'left' ? state.leftTeam : state.rightTeam;
    const upper = agentName.toUpperCase();
    if (state.preventDuplicate && upper !== currentAgentUpper && usedAgents.has(upper)) return;
    setPlayerField(side, index, 'agent', agentName);
    if (autoAdvance) {
      let next = team.players.findIndex((pl, idx) => idx > index && !pl.locked);
      if (next === -1) next = team.players.findIndex((pl, idx) => idx !== index && !pl.locked);
      if (next !== -1) selectTarget(side, next);
    }
  };

  const toggleAnimation = () => {
    if (state.isVisible) {
      if (state.animation === false) {
        update({ isVisible: false, dataState: 'hidden' });
        return;
      }
      update({ isVisible: false, dataState: 'closing' });
      setTimeout(() => update((p) => (p.isVisible ? p : { ...p, dataState: 'hidden' })), 500);
    } else {
      update((p) => ({
        ...p,
        isVisible: true,
        dataState: 'open',
        revealNonce: (p.revealNonce || 0) + 1,
      }));
    }
  };

  const copyObsLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/overlay/agent-select`);
    } catch (e) { /* clipboard may be blocked */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const filteredAgents = AGENT_LIST.filter((a) => {
    const roleOk = roleFilter === 'All' || a.role === roleFilter;
    const searchOk = !search.trim() || a.name.toLowerCase().includes(search.trim().toLowerCase());
    return roleOk && searchOk;
  }).sort((a, b) => a.name.localeCompare(b.name));

  const sponsors = state.sponsors || [];
  const showSponsors = state.showSponsors !== false;
  const sponsorAnimation = state.sponsorAnimation !== false;
  const sponsorHoldSeconds = Math.max(1, Number(state.sponsorHoldSeconds) || 5);
  const sponsorFadeInMs = Math.max(0, Number(state.sponsorFadeInMs ?? 150));
  const sponsorFadeOutMs = Math.max(0, Number(state.sponsorFadeOutMs ?? 800));
  const sponsorGapMs = Math.max(0, Number(state.sponsorGapMs ?? 150));
  const cardTintValue = /^#[0-9a-fA-F]{6}$/.test(state.cardTint || '') ? state.cardTint : '#141618';
  const showStats = state.showStats === true;
  const overlayHeight = 340;
  const previewHeight = Math.round(overlayHeight * previewScale);

  const addSponsors = async (files) => {
    const list = Array.from(files || []);
    if (!list.length) return;
    const urls = (await Promise.all(list.map((f) => fileToSponsorDataUrl(f).catch(() => null)))).filter(Boolean);
    if (urls.length) update((p) => ({ ...p, sponsors: [...(p.sponsors || []), ...urls] }));
  };

  const moveSponsor = (index, direction) => {
    update((p) => {
      const list = [...(p.sponsors || [])];
      const target = index + direction;
      if (target < 0 || target >= list.length) return p;
      [list[index], list[target]] = [list[target], list[index]];
      return { ...p, sponsors: list };
    });
  };

  const renderTeamColumn = (side) => {
    const team = side === 'left' ? state.leftTeam : state.rightTeam;
    const isTeamA = side === 'left';
    const cleanName = (team.name || (isTeamA ? 'Team A' : 'Team B')).trim();
    return (
      <div className={`cas-team-col ${isTeamA ? 'team-a' : 'team-b'}`}>
        <div className="cas-team-head">
          <div className="cas-team-label">
            <span>{cleanName}</span>
            <span className="cas-team-badge">{isTeamA ? 'TEAM A' : 'TEAM B'}</span>
          </div>
          <span className="cas-team-badge">{team.side}</span>
        </div>
        {team.players.map((p, i) => {
          const isSelected = pickerSide === side && pickerIndex === i;
          const dotClass = `cas-status-dot ${p.locked ? `locked ${isTeamA ? 'team-a' : 'team-b'}` : p.agent ? 'has-agent' : ''}`;
          return (
            <div
              key={i}
              className={`cas-player-row ${isTeamA ? 'team-a' : 'team-b'} ${isSelected ? 'active' : ''}`}
              onClick={() => selectTarget(side, i)}
            >
              <span className={dotClass} title={p.locked ? 'Locked' : p.agent ? 'Agent selected' : 'Empty'} />
              <input
                className="cas-row-input"
                value={p.name}
                onChange={(e) => setPlayerField(side, i, 'name', e.target.value)}
                placeholder={`Player ${i + 1}`}
                aria-label={`${cleanName} player ${i + 1} name`}
              />
              <select
                className="cas-row-select"
                value={p.agent}
                onChange={(e) => setPlayerField(side, i, 'agent', e.target.value)}
                aria-label={`${cleanName} player ${i + 1} agent`}
              >
                <option value="">Agent</option>
                {AGENT_LIST.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
              </select>
              <button
                type="button"
                className={`cas-lock-btn ${p.locked ? 'locked' : ''}`}
                disabled={!p.agent}
                onClick={(e) => { e.stopPropagation(); if (p.agent) lockSlot(side, i, !p.locked); }}
                title={p.locked ? 'Unlock player' : 'Lock player'}
              >
                {p.locked ? 'Locked' : 'Lock'}
              </button>
              <button
                type="button"
                className="cas-icon-btn"
                onClick={(e) => { e.stopPropagation(); clearSlot(side, i); }}
                title="Clear player"
                aria-label="Clear player"
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="cas-root">
      <header className="cas-topbar">
        <div className="cas-topbar-left">
          <a href="/workspace" className="cas-btn cas-btn-ghost">Back to Workspace</a>
          <h1 className="cas-title">Agent Select Control</h1>
        </div>

        <div className="cas-topbar-center">
          <label className="cas-inline-field">
            Map
            <select
              className="cas-select"
              value={state.mapName}
              onChange={(e) => update({ mapName: e.target.value })}
            >
              {maps.map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
            </select>
          </label>
          <label className="cas-inline-field">
            Timer
            <input
              className="cas-input"
              type="number"
              min="1"
              value={state.timer.total}
              onChange={(e) => {
                const total = Math.max(0, Number(e.target.value) || 0);
                update((p) => ({ ...p, timer: { ...p.timer, total, remaining: total, running: false } }));
              }}
              style={{ width: 66 }}
              aria-label="Timer seconds"
            />
            <span>s</span>
          </label>
          <button
            type="button"
            className="cas-btn cas-btn-primary"
            onClick={() => update((p) => ({
              ...p,
              timer: {
                ...p.timer,
                remaining: p.timer.remaining > 0 ? p.timer.remaining : p.timer.total,
                running: !p.timer.running,
              },
            }))}
          >
            {state.timer.running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            className="cas-btn cas-btn-ghost"
            onClick={() => update((p) => ({ ...p, timer: { ...p.timer, remaining: p.timer.total, running: false } }))}
          >
            Reset
          </button>
        </div>

        <div className="cas-topbar-right">
          <button
            type="button"
            className={`cas-anim-pill ${state.isVisible ? 'on' : 'off'}`}
            onClick={toggleAnimation}
            title="Toggle overlay enter/exit animation"
          >
            <span className="cas-dot" />
            Animation {state.isVisible ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`cas-anim-pill ${showStats ? 'on' : 'off'}`}
            onClick={() => update({ showStats: !showStats })}
            title="Show or hide the stats panel on the overlay"
          >
            <span className="cas-dot" />
            {showStats ? 'Hide Stats' : 'Show Stats'}
          </button>
          <button type="button" className="cas-btn cas-btn-ghost" onClick={copyObsLink}>
            {copied ? 'Copied!' : 'Copy OBS Link'}
          </button>
        </div>
      </header>

      <div className="cas-content">
        <section className="cas-card cas-preview-card">
          <div className="cas-section-head" style={{ marginBottom: 8 }}>
            <h2 className="cas-card-title">Live Preview</h2>
          </div>
          <div
            ref={previewRef}
            className="cas-preview-frame"
            style={{ height: previewHeight }}
          >
            <div className="cas-preview-inner" style={{ height: overlayHeight, transform: `scale(${previewScale})` }}>
              <OverlayAgentSelect />
            </div>
          </div>
        </section>

        <section className="cas-card">
          <div className="cas-section-head">
            <h2 className="cas-card-title">Teams & Series</h2>
            <div className="cas-toolbar">
              <label className="cas-inline-field">
                Series Format
                <select
                  className="cas-select"
                  value={bestOf}
                  onChange={(e) => changeBestOf(e.target.value)}
                  aria-label="Series format"
                >
                  <option value={3}>BO3 (2 wins)</option>
                  <option value={5}>BO5 (3 wins)</option>
                  <option value={7}>BO7 (4 wins)</option>
                </select>
              </label>
              <button type="button" className="cas-btn cas-btn-ghost cas-btn-xs" onClick={swapSides}>Swap Sides</button>
            </div>
          </div>
          <div className="cas-teams-grid">
            {['left', 'right'].map((side) => {
              const team = side === 'left' ? state.leftTeam : state.rightTeam;
              const key = side === 'left' ? 'leftTeam' : 'rightTeam';
              const isTeamA = side === 'left';
              const teamLabel = isTeamA ? 'Team A' : 'Team B';
              const score = getScore(side);
              const setTeam = (patch) => update((p) => ({ ...p, [key]: { ...p[key], ...patch } }));
              return (
                <div key={side} className={`cas-team-card ${isTeamA ? 'team-a' : 'team-b'}`}>
                  <div className="cas-team-card-head">
                    <span className="cas-team-badge">{isTeamA ? 'TEAM A' : 'TEAM B'}</span>
                    <span className={`cas-side-chip ${String(team.side).toUpperCase() === 'ATK' ? 'atk' : 'def'}`}>{team.side}</span>
                  </div>
                  <div className="cas-team-top">
                    <label className="cas-logo-slot" title={`Upload ${teamLabel} logo`}>
                      {team.logo ? <img src={team.logo} alt={`${teamLabel} logo`} /> : <span className="cas-logo-placeholder">Logo</span>}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (!f) return;
                          const r = new FileReader();
                          r.onload = () => setTeam({ logo: r.result });
                          r.readAsDataURL(f);
                        }}
                      />
                      {team.logo ? (
                        <button
                          type="button"
                          className="cas-logo-clear"
                          onClick={(ev) => { ev.preventDefault(); ev.stopPropagation(); setTeam({ logo: null }); }}
                          title="Remove logo"
                          aria-label={`Remove ${teamLabel} logo`}
                        >
                          ×
                        </button>
                      ) : null}
                    </label>
                    <div className="cas-team-fields">
                      <input
                        className="cas-input cas-team-name"
                        value={team.name}
                        onChange={(e) => setTeam({ name: e.target.value })}
                        placeholder={`${teamLabel} name`}
                        aria-label={`${teamLabel} name`}
                      />
                      <input
                        className="cas-input cas-team-tag"
                        value={team.shortTag}
                        onChange={(e) => setTeam({ shortTag: e.target.value })}
                        placeholder="Tag"
                        aria-label={`${teamLabel} short tag`}
                      />
                    </div>
                  </div>
                  <div className="cas-team-bottom">
                    <div className="cas-score-row">
                      <span className="cas-score-label">Score</span>
                      <div className="cas-score-stepper">
                        <button
                          type="button"
                          className="cas-score-btn"
                          onClick={() => stepScore(side, -1)}
                          disabled={score <= 0}
                          aria-label={`Decrease ${teamLabel} score`}
                        >
                          −
                        </button>
                        <span className="cas-score-value">{score}</span>
                        <button
                          type="button"
                          className="cas-score-btn"
                          onClick={() => stepScore(side, 1)}
                          disabled={score >= maxWins}
                          aria-label={`Increase ${teamLabel} score`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="cas-stats-row">
                    <label className="cas-stat-field">
                      MAP WIN%
                      <input
                        className="cas-input"
                        type="number"
                        min="0"
                        max="100"
                        value={Number((team.stats || {}).mapWin ?? 50)}
                        onChange={(e) => setTeam({
                          stats: { ...(team.stats || {}), mapWin: Math.max(0, Math.min(100, Math.floor(Number(e.target.value) || 0))) },
                        })}
                        aria-label={`${teamLabel} map win percent`}
                      />
                    </label>
                    <label className="cas-stat-field">
                      {String(team.side).toUpperCase() === 'ATK' ? 'ATK' : 'DEF'} WIN%
                      <input
                        className="cas-input"
                        type="number"
                        min="0"
                        max="100"
                        value={Number((team.stats || {}).sideWin ?? 50)}
                        onChange={(e) => setTeam({
                          stats: { ...(team.stats || {}), sideWin: Math.max(0, Math.min(100, Math.floor(Number(e.target.value) || 0))) },
                        })}
                        aria-label={`${teamLabel} side win percent`}
                      />
                    </label>
                    <label className="cas-stat-field">
                      COMP PICK%
                      <input
                        className="cas-input"
                        type="number"
                        min="0"
                        max="100"
                        value={Number((team.stats || {}).compPick ?? 40)}
                        onChange={(e) => setTeam({
                          stats: { ...(team.stats || {}), compPick: Math.max(0, Math.min(100, Math.floor(Number(e.target.value) || 0))) },
                        })}
                        aria-label={`${teamLabel} comp pick percent`}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="cas-card">
          <div className="cas-section-head">
            <h2 className="cas-card-title">Sponsors</h2>
            <div className="cas-toolbar">
              <label className="cas-btn cas-btn-ghost cas-btn-xs">
                Add Sponsor Images
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    addSponsors(e.target.files);
                    e.target.value = '';
                  }}
                  style={{ display: 'none' }}
                />
              </label>
              {sponsors.length > 0 && (
                <button type="button" className="cas-btn cas-btn-ghost cas-btn-xs" onClick={() => update({ sponsors: [] })}>
                  Clear Sponsors
                </button>
              )}
            </div>
          </div>
          <div className="cas-sponsor-controls">
            <label className="cas-inline-field">
              Hold Duration (seconds)
              <input
                className="cas-input"
                type="number"
                min="1"
                step="1"
                value={sponsorHoldSeconds}
                onChange={(e) => update({ sponsorHoldSeconds: Math.max(1, Math.floor(Number(e.target.value) || 1)) })}
                style={{ width: 72 }}
                aria-label="Sponsor hold duration in seconds"
              />
            </label>
            <label className="cas-inline-field">
              Fade-In (ms)
              <input
                className="cas-input"
                type="number"
                min="0"
                step="10"
                value={sponsorFadeInMs}
                onChange={(e) => update({ sponsorFadeInMs: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                style={{ width: 72 }}
                aria-label="Sponsor fade-in duration in milliseconds"
              />
            </label>
            <label className="cas-inline-field">
              Fade-Out (ms)
              <input
                className="cas-input"
                type="number"
                min="0"
                step="10"
                value={sponsorFadeOutMs}
                onChange={(e) => update({ sponsorFadeOutMs: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                style={{ width: 72 }}
                aria-label="Sponsor fade-out duration in milliseconds"
              />
            </label>
            <label className="cas-inline-field">
              Gap (ms)
              <input
                className="cas-input"
                type="number"
                min="0"
                step="10"
                value={sponsorGapMs}
                onChange={(e) => update({ sponsorGapMs: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                style={{ width: 72 }}
                aria-label="Gap between sponsors in milliseconds"
              />
            </label>
            <button
              type="button"
              className={`cas-anim-pill ${showSponsors ? 'on' : 'off'}`}
              onClick={() => update({ showSponsors: !showSponsors })}
            >
              <span className="cas-dot" />
              Show Sponsors {showSponsors ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className={`cas-anim-pill ${sponsorAnimation ? 'on' : 'off'}`}
              onClick={() => update({ sponsorAnimation: !sponsorAnimation })}
            >
              <span className="cas-dot" />
              Animation {sponsorAnimation ? 'ON' : 'OFF'}
            </button>
          </div>
          {sponsors.length === 0 ? (
            <div className="cas-sponsor-empty">No sponsor images yet. Upload one or more images to show them in the center map card. The default logo shows when none are uploaded.</div>
          ) : (
            <div className="cas-sponsor-list">
              {sponsors.map((src, i) => (
                <div key={`${i}-${src.slice(-16)}`} className="cas-sponsor-item">
                  <img className="cas-sponsor-thumb" src={src} alt={`Sponsor ${i + 1}`} />
                  <div className="cas-sponsor-order">
                    <button
                      type="button"
                      className="cas-sponsor-move"
                      onClick={() => moveSponsor(i, -1)}
                      disabled={i === 0}
                      title="Move sponsor earlier"
                      aria-label={`Move sponsor ${i + 1} earlier`}
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      className="cas-sponsor-move"
                      onClick={() => moveSponsor(i, 1)}
                      disabled={i === sponsors.length - 1}
                      title="Move sponsor later"
                      aria-label={`Move sponsor ${i + 1} later`}
                    >
                      ›
                    </button>
                  </div>
                  <button
                    type="button"
                    className="cas-sponsor-remove"
                    onClick={() => update((p) => ({ ...p, sponsors: (p.sponsors || []).filter((_, idx) => idx !== i) }))}
                    title="Remove sponsor"
                    aria-label={`Remove sponsor ${i + 1}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="cas-card">
          <div className="cas-section-head">
            <h2 className="cas-card-title">5v5 Agent Selection</h2>
            <div className="cas-toolbar">
              <label className="cas-check">
                <input
                  type="checkbox"
                  checked={state.preventDuplicate}
                  onChange={(e) => update({ preventDuplicate: e.target.checked })}
                />
                Prevent Duplicate Pick
              </label>
              <button type="button" className="cas-btn cas-btn-ghost cas-btn-xs" onClick={() => lockAll(true)}>Lock All</button>
              <button type="button" className="cas-btn cas-btn-ghost cas-btn-xs" onClick={() => lockAll(false)}>Unlock All</button>
              <button
                type="button"
                className={`cas-btn cas-btn-xs ${confirmReset ? 'cas-btn-danger' : 'cas-btn-ghost'}`}
                onClick={requestReset}
              >
                {confirmReset ? 'Confirm Reset?' : 'Reset Draft'}
              </button>
            </div>
          </div>
          <div className="cas-teams-grid">
            {renderTeamColumn('left')}
            {renderTeamColumn('right')}
          </div>
        </section>

        <section className="cas-card">
          <div className="cas-section-head">
            <h2 className="cas-card-title">Visual Agent Picker</h2>
          </div>
          <div className={`cas-target-line ${pickerSide === 'left' ? 'team-a' : 'team-b'}`}>
            <span className="cas-target-label">Picking for:</span>
            <span className="cas-target-name">
              {(currentPlayer.name || `Player ${pickerIndex + 1}`).toUpperCase()} ({(currentTeam.name || (pickerSide === 'left' ? 'TEAM A' : 'TEAM B')).toUpperCase()} - Slot {pickerIndex + 1})
            </span>
          </div>
          <div className="cas-picker-controls">
            <input
              className="cas-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search agent..."
              aria-label="Search agent"
            />
            <div className="cas-pill-row">
              {['All', ...ROLES].map((role) => (
                <button
                  key={role}
                  type="button"
                  className={`cas-pill ${roleFilter === role ? 'active' : ''}`}
                  onClick={() => setRoleFilter(role)}
                >
                  {role}
                </button>
              ))}
            </div>
            <label className="cas-check" style={{ marginLeft: 'auto' }}>
              <input type="checkbox" checked={autoAdvance} onChange={(e) => setAutoAdvance(e.target.checked)} />
              Auto-advance to next unlocked slot
            </label>
          </div>
          <div className="cas-agent-grid">
            {filteredAgents.map((a) => {
              const upper = a.name.toUpperCase();
              const taken = state.preventDuplicate && usedAgents.has(upper);
              const selected = currentAgentUpper === upper;
              const src = agentIconSrc(a.name);
              return (
                <button
                  key={a.name}
                  type="button"
                  className={`cas-agent-btn ${selected ? 'selected' : ''} ${taken ? 'taken' : ''}`}
                  onClick={() => pickAgent(a.name)}
                  disabled={taken}
                  title={taken ? `${a.name} is already picked` : `Pick ${a.name}`}
                >
                  {src && (
                    <img
                      className="cas-agent-portrait"
                      src={src}
                      alt={a.name}
                      onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                    />
                  )}
                  <span className="cas-agent-name">{a.name}</span>
                  {taken && <span className="cas-agent-taken">PICKED</span>}
                </button>
              );
            })}
            {filteredAgents.length === 0 && (
              <div className="muted" style={{ gridColumn: '1 / -1', padding: '12px 4px', fontSize: 13 }}>
                No agents match this search.
              </div>
            )}
          </div>
        </section>

        <section className="cas-card">
          <button
            type="button"
            className="cas-settings-toggle"
            onClick={() => setShowSettings((v) => !v)}
            aria-expanded={showSettings}
          >
            <span>Appearance & Settings</span>
            <span className="cas-chevron">{showSettings ? '▾ Hide' : '▸ Show'}</span>
          </button>
          {showSettings && (
            <div className="cas-settings-body">
              <div className="cas-settings-row">
                <span className="cas-settings-label">Team Name Font</span>
                <select
                  className="cas-select"
                  value={state.fontTeam}
                  onChange={(e) => update({ fontTeam: e.target.value })}
                  style={{ minWidth: 200 }}
                >
                  <option value="">Default</option>
                  {fonts.map((f) => <option key={f.path} value={f.family}>{f.name}</option>)}
                </select>
                <input
                  type="file"
                  accept=".ttf,.otf,.woff,.woff2"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const r = new FileReader();
                    r.onload = () => {
                      const family = f.name.replace(/\.[^.]+$/, '');
                      const style = document.createElement('style');
                      style.textContent = `@font-face { font-family: "${family}"; src: url("${r.result}"); font-display: swap; }`;
                      document.head.appendChild(style);
                      setFonts((prev) => [...prev, { name: family, family, path: r.result, format: 'uploaded' }]);
                      update({ fontTeam: family });
                    };
                    r.readAsDataURL(f);
                  }}
                  style={{ color: '#9ba8b6', fontSize: 12 }}
                />
              </div>
              <div className="cas-settings-row">
                <span className="cas-settings-label">UI / Player / Label Font</span>
                <select
                  className="cas-select"
                  value={state.fontUI}
                  onChange={(e) => update({ fontUI: e.target.value })}
                  style={{ minWidth: 200 }}
                >
                  <option value="">Default</option>
                  {fonts.map((f) => <option key={f.path} value={f.family}>{f.name}</option>)}
                </select>
                <input
                  type="file"
                  accept=".ttf,.otf,.woff,.woff2"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const r = new FileReader();
                    r.onload = () => {
                      const family = f.name.replace(/\.[^.]+$/, '');
                      const style = document.createElement('style');
                      style.textContent = `@font-face { font-family: "${family}"; src: url("${r.result}"); font-display: swap; }`;
                      document.head.appendChild(style);
                      setFonts((prev) => [...prev, { name: family, family, path: r.result, format: 'uploaded' }]);
                      update({ fontUI: family });
                    };
                    r.readAsDataURL(f);
                  }}
                  style={{ color: '#9ba8b6', fontSize: 12 }}
                />
              </div>
              <div className="cas-settings-row">
                <span className="cas-settings-label">Player Name Color</span>
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(state.playerNameColor) ? state.playerNameColor : '#e8d59b'}
                  onChange={(e) => update({ playerNameColor: e.target.value })}
                  aria-label="Player name color picker"
                  style={{ width: 34, height: 28, padding: 0, border: '1px solid rgba(255,255,255,0.18)', borderRadius: 6, background: 'transparent', cursor: 'pointer' }}
                />
                <input
                  className="cas-input"
                  value={nameColorDraft}
                  onChange={(e) => {
                    const value = e.target.value;
                    setNameColorDraft(value);
                    if (/^#[0-9a-fA-F]{6}$/.test(value)) update({ playerNameColor: value });
                  }}
                  onBlur={() => {
                    if (!/^#[0-9a-fA-F]{6}$/.test(nameColorDraft)) setNameColorDraft(state.playerNameColor || '#e8d59b');
                  }}
                  placeholder="#e8d59b"
                  aria-label="Player name hex color"
                  style={{ width: 96, fontFamily: 'monospace' }}
                />
                <button
                  type="button"
                  className="cas-btn cas-btn-ghost cas-btn-xs"
                  onClick={() => update({ playerNameColor: '#e8d59b' })}
                >
                  Reset
                </button>
              </div>
              <div className="cas-settings-row">
                <span className="cas-settings-label">Card Background Tint</span>
                <input
                  type="color"
                  value={cardTintValue}
                  onChange={(e) => update({ cardTint: e.target.value })}
                  aria-label="Card background tint picker"
                  style={{ width: 34, height: 28, padding: 0, border: '1px solid rgba(255,255,255,0.18)', borderRadius: 6, background: 'transparent', cursor: 'pointer' }}
                />
                <input
                  className="cas-input"
                  value={state.cardTint || ''}
                  onChange={(e) => {
                    const value = e.target.value;
                    update({ cardTint: /^#[0-9a-fA-F]{6}$/.test(value) ? value : '' });
                  }}
                  placeholder="Side default"
                  aria-label="Card background tint hex color"
                  style={{ width: 108, fontFamily: 'monospace' }}
                />
                <button
                  type="button"
                  className="cas-btn cas-btn-ghost cas-btn-xs"
                  onClick={() => update({ cardTint: '' })}
                >
                  Reset to Side Default
                </button>
              </div>
              <div className="cas-settings-row">
                <span className="cas-settings-label">Intro / Outro Animations</span>
                <button
                  type="button"
                  className={`cas-anim-pill ${state.animation !== false ? 'on' : 'off'}`}
                  onClick={() => update({ animation: state.animation === false })}
                  title="Turn card intro, curtain and outro animations on or off"
                >
                  <span className="cas-dot" />
                  Animations {state.animation !== false ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="cas-settings-row">
                <span className="cas-settings-label">Phase Label</span>
                <input
                  className="cas-input"
                  value={state.phaseLabel}
                  onChange={(e) => update({ phaseLabel: e.target.value })}
                  placeholder="AGENT SELECT"
                  style={{ minWidth: 220 }}
                />
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
