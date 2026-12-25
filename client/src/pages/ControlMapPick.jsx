import { useState } from 'react';
import { useMapPickState } from '../hooks/useMapPickState';
import { MP_MAP_OPTIONS, MP_TEAM_OPTIONS } from '../data/mapPickDefault';
import { ACCENT_PRESETS, accentPair } from '../data/breakdownDefault';
import './control-map-pick.css';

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
        resolve(canvas.toDataURL('image/webp', 0.9));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const VCT_LOGO = 'https://upload.wikimedia.org/wikipedia/commons/1/1b/VCT_Logo.png';

function LogoField({ label, value, onChange }) {
  return (
    <div className="cmp-logo-field">
      <div className="cmp-logo-preview">
        <img
          src={value || VCT_LOGO}
          alt={`${label} logo`}
          className={value ? '' : 'cmp-logo-fallback'}
          onError={(e) => {
            if (e.currentTarget.src !== VCT_LOGO) {
              e.currentTarget.src = VCT_LOGO;
            }
            e.currentTarget.classList.add('cmp-logo-fallback');
          }}
        />
      </div>
      <div className="cmp-logo-controls">
        <span className="cmp-label">{label}</span>
        <div className="cmp-row">
          <label className="cmp-btn cmp-btn-ghost cmp-btn-sm">
            Upload
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                const url = await fileToDataUrl(f, 256, 256).catch(() => null);
                if (url) onChange(url);
              }}
            />
          </label>
          {value ? (
            <button type="button" className="cmp-btn cmp-btn-ghost cmp-btn-sm" onClick={() => onChange('')}>Remove</button>
          ) : null}
        </div>
        <input
          className="cmp-input"
          type="text"
          value={value && !String(value).startsWith('data:') ? value : ''}
          placeholder="Or paste an image URL..."
          onChange={(e) => debouncedUpdate((p) => {
            const key = label.startsWith('Team 1') ? 'team1' : 'team2';
            return { ...p, [key]: { ...p[key], logo: e.target.value } };
          })}
          aria-label={`${label} URL`}
        />
      </div>
    </div>
  );
}

function TeamFields({ title, team, onPatch }) {
  return (
    <div className="cmp-team">
      <span className="cmp-pill">{title}</span>
      <label className="cmp-field">
        <span className="cmp-label">Tag</span>
        <input
          className="cmp-input cmp-tag-input"
          value={team.tag}
          maxLength={4}
          onChange={(e) => onPatch({ tag: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) })}
          placeholder="TAG"
        />
      </label>
      <LogoField label={`${title} logo`} value={team.logo} onChange={(logo) => onPatch({ logo })} />
    </div>
  );
}

export default function ControlMapPick() {
  const [state, update, reset, debouncedUpdate] = useMapPickState();
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const setTeam = (key, patch) => {
    const fn = Object.prototype.hasOwnProperty.call(patch || {}, 'tag') ? debouncedUpdate : update;
    fn((p) => ({ ...p, [key]: { ...p[key], ...patch } }));
  };

  const setBan = (index, patch) => update((p) => ({
    ...p,
    bans: p.bans.map((b, i) => (i === index ? { ...b, ...patch } : b)),
  }));

  const setMapCol = (index, patch) => update((p) => ({
    ...p,
    maps: p.maps.map((m, i) => (i === index ? { ...m, ...patch } : m)),
  }));

  const flipSide = (side) => (side === 'team1' ? 'team2' : side === 'team2' ? 'team1' : side);

  const swapTeams = () => update((p) => ({
    ...p,
    team1: { ...p.team2 },
    team2: { ...p.team1 },
    bans: p.bans.map((b) => ({ ...b, team: flipSide(b.team) })),
    maps: p.maps.map((m) => ({ ...m, def: flipSide(m.def), pick: flipSide(m.pick), winner: flipSide(m.winner) })),
  }));

  const applyAccent = (hex) => {
    const valid = /^#[0-9a-fA-F]{6}$/.test(hex || '') ? hex : '#d93644';
    update({ ...accentPair(valid) });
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

  const copyObsLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/overlay/map-pick`);
    } catch (e) { /* clipboard may be blocked */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const tagOf = (key) => String((key === 'team2' ? state.team2 : state.team1).tag || 'TEAM').toUpperCase();

  return (
    <div className="cmp-root">
      <header className="cmp-topbar">
        <div className="cmp-topbar-left">
          <a href="/workspace" className="cmp-btn cmp-btn-ghost cmp-btn-sm">← Workspace</a>
          <h1 className="cmp-title">Map Pick Control</h1>
        </div>
        <div className="cmp-topbar-right">
          <span className="cmp-live-pill"><span className="cmp-live-dot" /> Live sync</span>
          <button type="button" className="cmp-btn cmp-btn-ghost cmp-btn-sm" onClick={copyObsLink}>
            {copied ? 'Copied!' : 'Copy OBS Link'}
          </button>
          <div className="cmp-format-toggle" role="group" aria-label="Series format">
            <button type="button" className={`cmp-format-btn ${state.seriesFormat !== 'bo5' ? 'active' : ''}`} onClick={() => update({ seriesFormat: 'bo3' })}>BO3</button>
            <button type="button" className={`cmp-format-btn ${state.seriesFormat === 'bo5' ? 'active' : ''}`} onClick={() => update({ seriesFormat: 'bo5' })}>BO5</button>
          </div>
          <label className="cmp-inline-field">
            <span className="cmp-label">Delay (ms)</span>
            <input
              className="cmp-input cmp-num-input"
              type="number"
              min="0"
              max="10000"
              step="50"
              value={state.introDelayMs}
              onChange={(e) => debouncedUpdate({ introDelayMs: Math.max(0, Math.min(10000, Number(e.target.value) || 0)) })}
            />
          </label>
          <button type="button" className="cmp-btn cmp-btn-sm" onClick={swapTeams}>⇄ Swap Teams</button>
          <button
            type="button"
            className={`cmp-btn cmp-btn-sm ${confirmReset ? 'cmp-btn-danger' : 'cmp-btn-ghost'}`}
            onClick={requestReset}
          >
            {confirmReset ? 'Confirm reset?' : 'Reset Defaults'}
          </button>
        </div>
      </header>

      <div className="cmp-content">
        <section className="cmp-card">
          <div className="cmp-card-head">
            <h2>Header &amp; Matchup</h2>
            <span className="cmp-muted">Tags, logos, subtitle and accent color.</span>
          </div>
          <div className="cmp-grid cmp-grid-2">
            <label className="cmp-field">
              <span className="cmp-label">Subtitle</span>
              <input
                className="cmp-input"
                value={state.subtitle}
                onChange={(e) => debouncedUpdate({ subtitle: e.target.value.toUpperCase() })}
                placeholder="MAP RESULT"
              />
            </label>
            <div className="cmp-field">
              <span className="cmp-label">Accent Color</span>
              <div className="cmp-row cmp-wrap">
                <input
                  type="color"
                  className="cmp-color"
                  value={/^#[0-9a-fA-F]{6}$/.test(state.accent || '') ? state.accent : '#d93644'}
                  onChange={(e) => applyAccent(e.target.value)}
                  aria-label="Accent color picker"
                />
                <input
                  className="cmp-input cmp-hex-input"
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
                    className={`cmp-preset ${state.accent.toLowerCase() === preset.accent.toLowerCase() ? 'active' : ''}`}
                    onClick={() => update({ accent: preset.accent, accent2: preset.accent2 })}
                  >
                    <span className="cmp-preset-swatch" style={{ background: `linear-gradient(135deg, ${preset.accent}, ${preset.accent2})` }} />
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <TeamFields title="Team 1" team={state.team1} onPatch={(patch) => setTeam('team1', patch)} />
            <TeamFields title="Team 2" team={state.team2} onPatch={(patch) => setTeam('team2', patch)} />
          </div>
        </section>

        <section className="cmp-card">
          <div className="cmp-card-head">
            <h2>Bans</h2>
            <span className="cmp-muted">Four ban slots, top to bottom.</span>
          </div>
          <div className="cmp-bans">
            {state.bans.map((b, i) => (
              <div className="cmp-ban-row" key={`ban-${i}`}>
                <span className="cmp-ban-index">{i + 1}</span>
                <label className="cmp-field">
                  <span className="cmp-label">Team</span>
                  <select
                    className="cmp-input"
                    value={b.team}
                    onChange={(e) => setBan(i, { team: e.target.value })}
                  >
                    {MP_TEAM_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>{`${t.label} — ${tagOf(t.value)}`}</option>
                    ))}
                  </select>
                </label>
                <label className="cmp-field">
                  <span className="cmp-label">Map</span>
                  <select
                    className="cmp-input"
                    value={b.map}
                    onChange={(e) => setBan(i, { map: e.target.value })}
                  >
                    {MP_MAP_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </label>
              </div>
            ))}
          </div>
        </section>

        <section className="cmp-card">
          <div className="cmp-card-head">
            <h2>Map Columns</h2>
            <span className="cmp-muted">Map, sides, result, score and winner.</span>
          </div>
          <div className={`cmp-maps ${state.seriesFormat === 'bo5' ? 'cmp-maps-bo5' : ''}`}>
            {state.maps.map((m, i) => (
              <div className="cmp-map-card" key={`map-${i}`}>
                <div className="cmp-map-head">
                  <span className="cmp-pill">Map {i + 1}</span>
                  <div className="cmp-radio-group" role="group" aria-label={`Map ${i + 1} match status`}>
                    <label className={`cmp-radio ${m.finished ? '' : 'active'}`}>
                      <input
                        type="radio"
                        name={`status-${i}`}
                        checked={!m.finished}
                        onChange={() => setMapCol(i, { finished: false })}
                      />
                      Upcoming / Live
                    </label>
                    <label className={`cmp-radio ${m.finished ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name={`status-${i}`}
                        checked={m.finished}
                        onChange={() => setMapCol(i, { finished: true })}
                      />
                      Match Finished
                    </label>
                  </div>
                </div>

                <label className="cmp-field">
                  <span className="cmp-label">Map</span>
                  <select
                    className="cmp-input"
                    value={m.map}
                    onChange={(e) => setMapCol(i, { map: e.target.value })}
                  >
                    {MP_MAP_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </label>

                <div className="cmp-grid cmp-grid-2">
                  <label className="cmp-field">
                    <span className="cmp-label">DEF</span>
                    <select
                      className="cmp-input"
                      value={m.def}
                      onChange={(e) => setMapCol(i, { def: e.target.value })}
                    >
                      {MP_TEAM_OPTIONS.map((t) => (
                        <option key={t.value} value={t.value}>{`${t.label} — ${tagOf(t.value)}`}</option>
                      ))}
                    </select>
                  </label>
                  <label className="cmp-field">
                    <span className="cmp-label">PICK</span>
                    <select
                      className="cmp-input"
                      value={m.pick}
                      onChange={(e) => setMapCol(i, { pick: e.target.value })}
                    >
                      {MP_TEAM_OPTIONS.map((t) => (
                        <option key={t.value} value={t.value}>{`${t.label} — ${tagOf(t.value)}`}</option>
                      ))}
                      <option value="decider">Decider</option>
                    </select>
                  </label>
                </div>

                <div className="cmp-grid cmp-grid-2">
                  <label className="cmp-field">
                    <span className="cmp-label">Team 1 Score</span>
                    <input
                      className="cmp-input"
                      type="number"
                      min="0"
                      max="99"
                      value={m.score1}
                      onChange={(e) => debouncedUpdate((p) => ({
                        ...p,
                        maps: p.maps.map((mm, idx) => (idx === i ? { ...mm, score1: e.target.value } : mm)),
                      }))}
                      placeholder="0"
                    />
                  </label>
                  <label className="cmp-field">
                    <span className="cmp-label">Team 2 Score</span>
                    <input
                      className="cmp-input"
                      type="number"
                      min="0"
                      max="99"
                      value={m.score2}
                      onChange={(e) => debouncedUpdate((p) => ({
                        ...p,
                        maps: p.maps.map((mm, idx) => (idx === i ? { ...mm, score2: e.target.value } : mm)),
                      }))}
                      placeholder="0"
                    />
                  </label>
                </div>

                <label className="cmp-field">
                  <span className="cmp-label">Winner</span>
                  <select
                    className="cmp-input"
                    value={m.winner}
                    onChange={(e) => setMapCol(i, { winner: e.target.value })}
                  >
                    {MP_TEAM_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>{`${t.label} — ${tagOf(t.value)}`}</option>
                    ))}
                  </select>
                </label>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
