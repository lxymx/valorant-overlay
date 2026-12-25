import { useEffect, useRef, useState } from 'react';
import { useBreakdownState } from '../hooks/useBreakdownState';
import { useAgentSelectState } from '../hooks/useAgentSelectState';
import { syncedAgent } from '../agentSelectSync';
import { agentIconSrc } from '../agentPortraits';
import {
  ACCENT_PRESETS, MAP_OPTIONS, ROUND_CONDITIONS,
  accentPair, mapArtPath,
} from '../data/breakdownDefault';
import {
  RoundConditionIcon, FirstKillsIcon, ThriftiesIcon, PostPlantsIcon, ClutchesIcon,
} from '../components/BreakdownCommon';
import OverlayTeamBreakdown from './OverlayTeamBreakdown';
import OverlayMapBreakdown from './OverlayMapBreakdown';
import './breakdown-panel.css';

function fileToDataUrl(file, maxW, maxH) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/webp', 0.86));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function PreviewFrame({ title, children }) {
  const frameRef = useRef(null);
  const [scale, setScale] = useState(0.2);
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width || 0;
      if (w > 0) setScale(w / 1920);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="bp-preview">
      <div className="bp-preview-head">
        <span>{title}</span>
        <span className="bp-preview-dims">1920 × 1080</span>
      </div>
      <div className="bp-preview-frame" ref={frameRef}>
        <div className="bp-preview-inner" style={{ width: 1920, height: 1080, transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function LogoField({ label, value, onChange, maxW = 256, maxH = 256 }) {
  return (
    <div className="bp-logo-field">
      <div className="bp-logo-preview">
        {value ? <img src={value} alt={`${label} preview`} /> : <span>Logo</span>}
      </div>
      <div className="bp-logo-controls">
        <div className="bp-field-label">{label}</div>
        <div className="bp-row">
          <label className="bp-btn bp-btn-ghost bp-btn-sm">
            Upload
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                const url = await fileToDataUrl(f, maxW, maxH).catch(() => null);
                if (url) onChange(url);
              }}
            />
          </label>
          {value ? (
            <button type="button" className="bp-btn bp-btn-ghost bp-btn-sm" onClick={() => onChange('')}>Remove</button>
          ) : null}
        </div>
        <input
          className="bp-input"
          type="text"
          value={value && !String(value).startsWith('data:') ? value : ''}
          placeholder="Or paste an image URL..."
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} URL`}
        />
      </div>
    </div>
  );
}

function TextureField({ value, onChange }) {
  const preview = value || '/assets/breakdown/accentTexture.webp';
  const isUrl = value && !String(value).startsWith('data:');
  return (
    <div className="bp-texture-field">
      <div className="bp-texture-preview">
        <img src={preview} alt="Accent texture preview" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
      </div>
      <div className="bp-texture-controls">
        <div className="bp-field-label">Accent Texture / Divider Image</div>
        <div className="bp-row bp-wrap">
          <label className="bp-btn bp-btn-ghost bp-btn-sm">
            Upload
            <input
              type="file"
              accept="image/png,image/webp,image/jpeg,image/svg+xml,.png,.webp,.jpg,.jpeg,.svg"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                let url = null;
                if (f.type === 'image/svg+xml' || /\.svg$/i.test(f.name)) {
                  url = await new Promise((resolve) => {
                    const r = new FileReader();
                    r.onload = () => resolve(r.result);
                    r.onerror = () => resolve(null);
                    r.readAsDataURL(f);
                  });
                } else {
                  url = await fileToDataUrl(f, 1024, 256).catch(() => null);
                }
                if (url) onChange(url);
              }}
            />
          </label>
          <button type="button" className="bp-btn bp-btn-ghost bp-btn-sm" onClick={() => onChange('')}>Reset to Default</button>
        </div>
        <input
          className="bp-input"
          type="text"
          value={isUrl ? value : ''}
          placeholder="/assets/breakdown/accentTexture.webp"
          onChange={(e) => onChange(e.target.value)}
          aria-label="Accent texture image URL"
        />
        <span className="bp-hint">Used on all divider lines and the map name container.</span>
      </div>
    </div>
  );
}

function Segmented({ options, value, onChange, ariaLabel }) {
  return (
    <div className="bp-seg" role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={`bp-seg-btn ${value === o.value ? 'active' : ''} ${o.className || ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const TABS = [
  { id: 'visual', label: 'Overlay Editor' },
  { id: 'stats', label: 'Stats Editor' },
  { id: 'obs', label: 'OBS Links' },
];

export default function BreakdownPanel() {
  const [state, update, reset] = useBreakdownState();
  const [agentState] = useAgentSelectState();
  const [copied, setCopied] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [tab, setTab] = useState('visual');

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const obsLinks = [
    { key: 'team', label: 'Team Breakdown', path: '/overlay/team-breakdown' },
    { key: 'map', label: 'Map Breakdown', path: '/overlay/map-breakdown' },
  ];

  const copyUrl = async (key, path) => {
    try {
      await navigator.clipboard.writeText(`${origin}${path}`);
    } catch (e) { /* clipboard may be blocked */ }
    setCopied(key);
    setTimeout(() => setCopied(''), 1500);
  };

  const setTeam = (side, patch) => {
    const key = side === 'left' ? 'leftTeam' : 'rightTeam';
    update((p) => ({ ...p, [key]: { ...p[key], ...patch } }));
  };

  const setStatus = (side, status) => {
    const other = status === 'WIN' ? 'LOSS' : 'WIN';
    update((p) => ({
      ...p,
      leftTeam: { ...p.leftTeam, status: side === 'left' ? status : other },
      rightTeam: { ...p.rightTeam, status: side === 'right' ? status : other },
    }));
  };

  const setPlayer = (side, index, field, value) => {
    const key = side === 'left' ? 'leftTeam' : 'rightTeam';
    update((p) => ({
      ...p,
      [key]: {
        ...p[key],
        players: p[key].players.map((pl, i) => (i === index ? { ...pl, [field]: value } : pl)),
      },
    }));
  };

  const stepScore = (side, delta) => {
    const key = side === 'left' ? 'leftTeam' : 'rightTeam';
    update((p) => ({
      ...p,
      [key]: { ...p[key], score: Math.max(0, Math.min(99, (Number(p[key].score) || 0) + delta)) },
    }));
  };

  const swapTeams = () => {
    update((p) => ({
      ...p,
      leftTeam: { ...p.rightTeam },
      rightTeam: { ...p.leftTeam },
      mapStats: { left: { ...p.mapStats.right }, right: { ...p.mapStats.left } },
      rounds: (p.rounds || []).map((r) => ({ ...r, winner: r.winner === 'left' ? 'right' : 'left' })),
    }));
  };

  const applyAccent = (hex) => {
    const valid = /^#[0-9a-fA-F]{6}$/.test(hex || '') ? hex : '#d93644';
    update({ ...accentPair(valid) });
  };

  const setMap = (name) => {
    update({ mapName: name, mapImage: mapArtPath(name) });
  };

  const setMapStat = (side, field, value) => {
    update((p) => ({
      ...p,
      mapStats: { ...p.mapStats, [side]: { ...p.mapStats[side], [field]: value } },
    }));
  };

  const addRound = () => {
    update((p) => ({ ...p, rounds: [...(p.rounds || []), { winner: 'left', condition: 'elimination' }] }));
  };

  const setRound = (index, patch) => {
    update((p) => ({
      ...p,
      rounds: (p.rounds || []).map((r, i) => (i === index ? { ...r, ...patch } : r)),
    }));
  };

  const removeRound = (index) => {
    update((p) => ({ ...p, rounds: (p.rounds || []).filter((_, i) => i !== index) }));
  };

  const clearRounds = () => {
    update((p) => ({ ...p, rounds: [] }));
  };

  const requestReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 2500);
      return;
    }
    reset();
    setConfirmReset(false);
  };

  const renderTeamSettings = (side) => {
    const team = side === 'left' ? state.leftTeam : state.rightTeam;
    const label = side === 'left' ? 'Team A' : 'Team B';
    return (
      <div className="bp-team-settings">
        <div className="bp-team-settings-head">
          <span className={`bp-team-pill ${side === 'left' ? 'bp-team-a' : 'bp-team-b'}`}>{label}</span>
          <button
            type="button"
            className="bp-btn bp-btn-ghost bp-btn-sm"
            onClick={() => setStatus(side, team.status === 'WIN' ? 'LOSS' : 'WIN')}
          >
            {team.status === 'WIN' ? 'Winner' : 'Loser'} — tap to swap result
          </button>
        </div>
        <div className="bp-team-grid">
          <LogoField
            label={`${label} logo (1:1)`}
            value={team.logo}
            onChange={(v) => setTeam(side, { logo: v })}
          />
          <div className="bp-team-fields">
            <label className="bp-field">
              <span className="bp-field-label">Team tag (2–4 letters)</span>
              <input
                className="bp-input bp-tag-input"
                value={team.tag}
                maxLength={4}
                onChange={(e) => setTeam(side, { tag: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) })}
                placeholder="TAG"
              />
            </label>
            <div className="bp-field">
              <span className="bp-field-label">Final map score</span>
              <div className="bp-stepper">
                <button type="button" className="bp-step-btn" onClick={() => stepScore(side, -1)} disabled={(Number(team.score) || 0) <= 0} aria-label={`Decrease ${label} score`}>−</button>
                <span className="bp-step-value">{Math.max(0, Number(team.score) || 0)}</span>
                <button type="button" className="bp-step-btn" onClick={() => stepScore(side, 1)} aria-label={`Increase ${label} score`}>+</button>
              </div>
            </div>
            <div className="bp-field">
              <span className="bp-field-label">Result</span>
              <Segmented
                ariaLabel={`${label} result`}
                value={team.status}
                onChange={(v) => setStatus(side, v)}
                options={[
                  { value: 'WIN', label: 'WIN', className: 'bp-seg-win' },
                  { value: 'LOSS', label: 'LOSS', className: 'bp-seg-loss' },
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTeamBreakdownControls = (side) => {
    const team = side === 'left' ? state.leftTeam : state.rightTeam;
    const label = side === 'left' ? 'Team A' : 'Team B';
    const mvpIndex = Number(team.mvpIndex) || 0;
    const mvpAgent = syncedAgent(agentState, side, mvpIndex);
    return (
      <div className="bp-team-controls">
        <div className="bp-subhead">
          <span className={`bp-team-pill ${side === 'left' ? 'bp-team-a' : 'bp-team-b'}`}>{label}</span>
          <div className="bp-row bp-wrap">
            <span className="bp-sync-label">Synced from Agent Select</span>
            <span className="bp-muted">MVP radio moves a player to the spotlight.</span>
          </div>
        </div>
        <div className="bp-player-row bp-player-head-row">
          <span>MVP</span>
          <span>Agent (synced)</span>
          <span>Player name</span>
          <span>KDA</span>
          <span>ACS</span>
          <span>First Kills</span>
        </div>
        {team.players.map((p, i) => {
          const agent = syncedAgent(agentState, side, i);
          const icon = agentIconSrc(agent);
          return (
            <div className="bp-player-row" key={i}>
              <label className="bp-mvp-radio" title={`Make ${p.name || `Player ${i + 1}`} the MVP`}>
                <input
                  type="radio"
                  name={`mvp-${side}`}
                  checked={Number(team.mvpIndex) === i}
                  onChange={() => setTeam(side, { mvpIndex: i })}
                  aria-label={`${label} player ${i + 1} MVP`}
                />
                <span className="bp-radio-dot" />
              </label>
              <div className="bp-player-agent" title="Synced from Agent Select">
                <span className="bp-agent-thumb">
                  {icon ? <img src={icon} alt={agent} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} /> : null}
                </span>
                <span className={`bp-agent-badge ${agent ? '' : 'bp-agent-badge-empty'}`}>
                  {agent ? agent.toUpperCase() : 'NO AGENT'}
                </span>
              </div>
              <input
                className="bp-input"
                value={p.name}
                onChange={(e) => setPlayer(side, i, 'name', e.target.value)}
                placeholder={`Player ${i + 1}`}
                aria-label={`${label} player ${i + 1} name`}
              />
              <input
                className="bp-input"
                value={p.kda}
                onChange={(e) => setPlayer(side, i, 'kda', e.target.value)}
                placeholder="K/D/A"
                aria-label={`${label} player ${i + 1} KDA`}
              />
              <input
                className="bp-input"
                value={p.acs}
                onChange={(e) => setPlayer(side, i, 'acs', e.target.value)}
                placeholder="ACS"
                aria-label={`${label} player ${i + 1} ACS`}
              />
              <input
                className="bp-input"
                value={p.firstKills}
                onChange={(e) => setPlayer(side, i, 'firstKills', e.target.value)}
                placeholder="FK"
                aria-label={`${label} player ${i + 1} first kills`}
              />
            </div>
          );
        })}
        <div className="bp-mvp-note">
          Spotlight MVP: <strong>{String(team.players[mvpIndex]?.name || '—').toUpperCase()}</strong>
          {mvpAgent ? ` · ${mvpAgent.toUpperCase()}` : ''}
        </div>
      </div>
    );
  };

  const renderMapControls = (side) => {
    const label = side === 'left' ? 'Team A' : 'Team B';
    const st = state.mapStats[side] || {};
    return (
      <div className="bp-stats-block">
        <div className="bp-subhead">
          <span className={`bp-team-pill ${side === 'left' ? 'bp-team-a' : 'bp-team-b'}`}>{label}</span>
        </div>
        <div className="bp-stats-grid">
          <label className="bp-field">
            <span className="bp-field-label"><FirstKillsIcon className="bp-mini-icon" /> First Kills</span>
            <input className="bp-input" value={st.firstKills} onChange={(e) => setMapStat(side, 'firstKills', e.target.value)} placeholder="0" />
          </label>
          <label className="bp-field">
            <span className="bp-field-label"><ThriftiesIcon className="bp-mini-icon" /> Thrifties</span>
            <input className="bp-input" value={st.thrifties} onChange={(e) => setMapStat(side, 'thrifties', e.target.value)} placeholder="0" />
          </label>
          <label className="bp-field">
            <span className="bp-field-label"><ClutchesIcon className="bp-mini-icon" /> Clutches</span>
            <input className="bp-input" value={st.clutches} onChange={(e) => setMapStat(side, 'clutches', e.target.value)} placeholder="0" />
          </label>
          <div className="bp-field">
            <span className="bp-field-label"><PostPlantsIcon className="bp-mini-icon" /> Post Plants (X / Y)</span>
            <div className="bp-xy-row">
              <input className="bp-input" value={st.postPlants} onChange={(e) => setMapStat(side, 'postPlants', e.target.value)} placeholder="X" aria-label={`${label} post plants won`} />
              <span className="bp-slash">/</span>
              <input className="bp-input" value={st.postPlantsTotal} onChange={(e) => setMapStat(side, 'postPlantsTotal', e.target.value)} placeholder="Y" aria-label={`${label} post plants total`} />
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bp-root">
      <header className="bp-topbar">
        <div className="bp-topbar-left">
          <a href="/workspace" className="bp-btn bp-btn-ghost bp-btn-sm">← Workspace</a>
          <h1 className="bp-title">Breakdown Panel</h1>
        </div>
        <div className="bp-topbar-right">
          <span className="bp-live-pill"><span className="bp-live-dot" /> Live sync</span>
          <button
            type="button"
            className={`bp-btn bp-btn-sm ${confirmReset ? 'bp-btn-danger' : 'bp-btn-ghost'}`}
            onClick={requestReset}
          >
            {confirmReset ? 'Confirm reset?' : 'Reset defaults'}
          </button>
        </div>
      </header>

      <div className="bp-content">
        <section className="bp-preview-dock">
          <div className="bp-preview-dock-head">
            <h2>Live Previews</h2>
            <span className="bp-muted">Both overlays update live while you edit.</span>
          </div>
          <div className="bp-preview-grid">
            <PreviewFrame title="Team Breakdown Overlay">
              <OverlayTeamBreakdown previewState={state} />
            </PreviewFrame>
            <PreviewFrame title="Map Breakdown Overlay">
              <OverlayMapBreakdown previewState={state} />
            </PreviewFrame>
          </div>
        </section>

        <nav className="bp-tabs" role="tablist" aria-label="Breakdown panel tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`bp-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {tab === 'visual' && (
          <section className="bp-card bp-tab-panel" role="tabpanel">
            <div className="bp-card-head">
              <h2>Overlay Editor</h2>
              <span className="bp-muted">Visuals and branding shared by both overlays.</span>
            </div>

            <div className="bp-shared-grid">
              <div className="bp-field">
                <span className="bp-field-label">Accent color</span>
                <div className="bp-row bp-wrap">
                  <input
                    type="color"
                    className="bp-color"
                    value={/^#[0-9a-fA-F]{6}$/.test(state.accent || '') ? state.accent : '#d93644'}
                    onChange={(e) => applyAccent(e.target.value)}
                    aria-label="Accent color picker"
                  />
                  <input
                    className="bp-input bp-hex-input"
                    value={state.accent}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (/^#[0-9a-fA-F]{6}$/.test(v)) applyAccent(v);
                    }}
                    placeholder="#d93644"
                    aria-label="Accent hex color"
                  />
                  {ACCENT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={`bp-preset ${state.accent.toLowerCase() === preset.accent.toLowerCase() ? 'active' : ''}`}
                      onClick={() => update({ accent: preset.accent, accent2: preset.accent2 })}
                    >
                      <span className="bp-preset-swatch" style={{ background: `linear-gradient(135deg, ${preset.accent}, ${preset.accent2})` }} />
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bp-field">
                <span className="bp-field-label">Background</span>
                <Segmented
                  ariaLabel="Show or hide background"
                  value={state.showBackground !== false ? 'show' : 'hide'}
                  onChange={(v) => update({ showBackground: v === 'show' })}
                  options={[
                    { value: 'show', label: 'Show Background' },
                    { value: 'hide', label: 'Hide (OBS transparent)' },
                  ]}
                />
                <span className="bp-hint">Hide gives a clean transparent background for OBS Studio.</span>
              </div>
            </div>

            <div className="bp-texture-slot">
              <TextureField value={state.accentTexture || ''} onChange={(v) => update({ accentTexture: v })} />
            </div>

            <div className="bp-map-row">
              <div className="bp-field bp-map-select-field">
                <span className="bp-field-label">Map name</span>
                <select
                  className="bp-input bp-select"
                  value={MAP_OPTIONS.includes(state.mapName) ? state.mapName : ''}
                  onChange={(e) => { if (e.target.value) setMap(e.target.value); }}
                  aria-label="Map selector"
                >
                  {!MAP_OPTIONS.includes(state.mapName) && <option value="">{state.mapName || 'CUSTOM'}</option>}
                  {MAP_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div className="bp-field">
                <span className="bp-field-label">Map name text</span>
                <input
                  className="bp-input"
                  value={state.mapName}
                  onChange={(e) => update({ mapName: e.target.value.toUpperCase() })}
                  placeholder="MAP NAME"
                  aria-label="Map name text"
                />
              </div>
              <LogoField
                label="Map thumbnail"
                value={state.mapImage}
                onChange={(v) => update({ mapImage: v || mapArtPath(state.mapName) })}
                maxW={480}
                maxH={1024}
              />
              <button type="button" className="bp-btn bp-btn-ghost bp-btn-sm" onClick={() => update({ mapImage: mapArtPath(state.mapName) })}>
                Use map art
              </button>
            </div>

            <div className="bp-logos-grid">
              <LogoField
                label="Center broadcast logo"
                value={state.centerLogo}
                onChange={(v) => update({ centerLogo: v })}
                maxW={640}
                maxH={200}
              />
              <LogoField
                label="Right branding panel logo"
                value={state.brandingLogo}
                onChange={(v) => update({ brandingLogo: v })}
                maxW={420}
                maxH={420}
              />
            </div>
          </section>
        )}

        {tab === 'stats' && (
          <section className="bp-tab-panel bp-stats-split" role="tabpanel">
            <div className="bp-stats-col">
              <section className="bp-card">
                <div className="bp-card-head">
                  <h2>Teams</h2>
                  <div className="bp-row">
                    <span className="bp-muted">Logos, tags, scores, and win/loss results.</span>
                    <button type="button" className="bp-btn bp-btn-sm" onClick={swapTeams}>⇄ Swap Teams</button>
                  </div>
                </div>
                <div className="bp-two-col">
                  {renderTeamSettings('left')}
                  {renderTeamSettings('right')}
                </div>
              </section>

              <section className="bp-card">
                <div className="bp-card-head">
                  <h2>Team Breakdown — 5v5 Players</h2>
                  <span className="bp-muted">5 players per team. The MVP goes to the spotlight; the other 4 go to the bottom table.</span>
                </div>
                <div className="bp-stack">
                  {renderTeamBreakdownControls('left')}
                  {renderTeamBreakdownControls('right')}
                </div>
              </section>
            </div>

            <div className="bp-stats-col">
              <section className="bp-card">
                <div className="bp-card-head">
                  <h2>Map Breakdown — Stats & Round Timeline</h2>
                  <span className="bp-muted">Stats comparison and round-by-round timeline.</span>
                </div>

              <div className="bp-field bp-stat-icon-color">
                <span className="bp-field-label">Stat Icon Color</span>
                <div className="bp-row bp-wrap">
                  <input
                    type="color"
                    className="bp-color"
                    value={/^#[0-9a-fA-F]{6}$/.test(state.statIconColor || '') ? state.statIconColor : '#fffbd3'}
                    onChange={(e) => update({ statIconColor: e.target.value })}
                    aria-label="Stat icon color picker"
                  />
                  <input
                    className="bp-input bp-hex-input"
                    value={state.statIconColor || '#fffbd3'}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (/^#[0-9a-fA-F]{6}$/.test(v)) update({ statIconColor: v });
                    }}
                    placeholder="#fffbd3"
                    aria-label="Stat icon hex color"
                  />
                  <button
                    type="button"
                    className="bp-btn bp-btn-ghost bp-btn-sm"
                    onClick={() => update({ statIconColor: '#fffbd3' })}
                  >
                    Reset
                  </button>
                </div>
                <span className="bp-hint">Recolors the four center stat icons on the Map Breakdown overlay.</span>
              </div>

              <div className="bp-field bp-stat-icon-color">
                <span className="bp-field-label">Timeline Divider Line Color</span>
                <div className="bp-row bp-wrap">
                  <input
                    type="color"
                    className="bp-color"
                    value={/^#[0-9a-fA-F]{6}$/.test(state.timelineLineColor || '') ? state.timelineLineColor : '#ffffff'}
                    onChange={(e) => update({ timelineLineColor: e.target.value })}
                    aria-label="Timeline divider line color picker"
                  />
                  <input
                    className="bp-input bp-hex-input"
                    value={state.timelineLineColor || '#ffffff'}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (/^#[0-9a-fA-F]{6}$/.test(v)) update({ timelineLineColor: v });
                    }}
                    placeholder="#ffffff"
                    aria-label="Timeline divider line hex color"
                  />
                  <button
                    type="button"
                    className="bp-btn bp-btn-ghost bp-btn-sm"
                    onClick={() => update({ timelineLineColor: '#ffffff' })}
                  >
                    Reset
                  </button>
                </div>
                <span className="bp-hint">Sets the horizontal line under the round numbers on the Map Breakdown overlay.</span>
              </div>

              <div className="bp-two-col">
                {renderMapControls('left')}
                {renderMapControls('right')}
              </div>

              <div className="bp-card-head bp-timeline-head">
                <h2>Round Timeline</h2>
                <div className="bp-row">
                  <span className="bp-muted">{state.rounds.length} rounds</span>
                  <button type="button" className="bp-btn bp-btn-sm" onClick={addRound}>+ Add Round</button>
                  <button type="button" className="bp-btn bp-btn-ghost bp-btn-sm" onClick={clearRounds} disabled={state.rounds.length === 0}>Clear Rounds</button>
                  <button
                    type="button"
                    className={`bp-btn bp-btn-sm ${confirmReset ? 'bp-btn-danger' : 'bp-btn-ghost'}`}
                    onClick={requestReset}
                  >
                    {confirmReset ? 'Confirm reset?' : 'Reset All'}
                  </button>
                </div>
              </div>

              {state.rounds.length === 0 ? (
                <div className="bp-empty">No rounds yet. Click “+ Add Round” to build the timeline.</div>
              ) : (
                <div className="bp-rounds">
                  <div className="bp-round-row bp-round-head-row">
                    <span>#</span>
                    <span>Winner</span>
                    <span>Win condition</span>
                    <span />
                  </div>
                  {state.rounds.map((r, i) => (
                    <div className="bp-round-row" key={i}>
                      <span className="bp-round-num-cell">{i + 1}</span>
                      <Segmented
                        ariaLabel={`Round ${i + 1} winner`}
                        value={r.winner}
                        onChange={(v) => setRound(i, { winner: v })}
                        options={[
                          { value: 'left', label: 'Left', className: 'bp-seg-left' },
                          { value: 'right', label: 'Right', className: 'bp-seg-right' },
                        ]}
                      />
                      <div className="bp-condition-cell">
                        <span className={`bp-condition-icon ${r.winner === 'right' ? 'bp-condition-right' : 'bp-condition-left'}`}>
                          <RoundConditionIcon condition={r.condition} />
                        </span>
                        <select
                          className="bp-input bp-select"
                          value={r.condition}
                          onChange={(e) => setRound(i, { condition: e.target.value })}
                          aria-label={`Round ${i + 1} win condition`}
                        >
                          {ROUND_CONDITIONS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                        </select>
                      </div>
                      <button
                        type="button"
                        className="bp-icon-btn"
                        onClick={() => removeRound(i)}
                        title={`Remove round ${i + 1}`}
                        aria-label={`Remove round ${i + 1}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
              </section>
            </div>
          </section>
        )}

        {tab === 'obs' && (
          <section className="bp-card bp-tab-panel" role="tabpanel">
            <div className="bp-card-head">
              <h2>OBS Links</h2>
              <span className="bp-muted">Add each link as a Browser Source at 1920 × 1080 with a transparent background.</span>
            </div>
            <div className="bp-links-grid">
              {obsLinks.map((l) => (
                <div className="bp-link-card" key={l.key}>
                  <div className="bp-link-info">
                    <div className="bp-link-label">{l.label} — 1920 × 1080</div>
                    <code className="bp-link-url">{origin}{l.path}</code>
                  </div>
                  <div className="bp-row">
                    <button type="button" className="bp-btn bp-btn-sm" onClick={() => copyUrl(l.key, l.path)}>
                      {copied === l.key ? 'Copied!' : 'Copy URL'}
                    </button>
                    <a className="bp-btn bp-btn-ghost bp-btn-sm" href={l.path} target="_blank" rel="noreferrer">
                      Open Preview
                    </a>
                  </div>
                </div>
              ))}
            </div>
            <p className="bp-hint">In OBS Studio, create a Browser Source, paste the URL, set Width to 1920 and Height to 1080, and enable transparent background.</p>
          </section>
        )}
      </div>
    </div>
  );
}
