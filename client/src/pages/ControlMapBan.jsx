import { useState } from 'react';
import { useMapBanState } from '../hooks/useMapBanState';
import {
  MB_MAP_OPTIONS,
  MB_SIDE_OPTIONS,
  MB_TEAM_OPTIONS,
} from '../data/mapBanDefault';
import './control-map-ban.css';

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

export default function ControlMapBan() {
  const [state, update, reset, debouncedUpdate] = useMapBanState();
  const [confirmReset, setConfirmReset] = useState(false);

  const setColumn = (index, patch) => update((p) => ({
    ...p,
    columns: p.columns.map((c, i) => (i === index ? { ...c, ...patch } : c)),
  }));

  const setTeamTag = (key, tag) => {
    const clean = String(tag || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    debouncedUpdate((p) => ({ ...p, [key]: { ...p[key], tag: clean } }));
  };

  const addSponsor = () => update((p) => ({
    ...p,
    sponsorLogos: [
      ...p.sponsorLogos,
      { id: `sponsor-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, src: '' },
    ],
  }));

  const setSponsorSrc = (index, src) => update((p) => ({
    ...p,
    sponsorLogos: p.sponsorLogos.map((item, i) => (i === index ? { ...item, src } : item)),
  }));

  const removeSponsor = (index) => update((p) => ({
    ...p,
    sponsorLogos: p.sponsorLogos.filter((_, i) => i !== index),
  }));

  const moveSponsor = (index, dir) => update((p) => {
    const target = index + dir;
    if (target < 0 || target >= p.sponsorLogos.length) return p;
    const next = [...p.sponsorLogos];
    const item = next[index];
    next[index] = next[target];
    next[target] = item;
    return { ...p, sponsorLogos: next };
  });

  const swapTeams = () => update((p) => ({
    ...p,
    team1: { ...p.team2 },
    team2: { ...p.team1 },
    columns: p.columns.map((c) => ({ ...c, team: c.team === 'team2' ? 'team1' : 'team2' })),
  }));

  const requestReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 2500);
      return;
    }
    reset();
    setConfirmReset(false);
  };

  const uploadImage = async (file, maxW, maxH, apply) => {
    if (!file) return;
    const url = await fileToDataUrl(file, maxW, maxH).catch(() => null);
    if (url) apply(url);
  };

  const tagOf = (key) => String((key === 'team2' ? state.team2 : state.team1).tag || 'TEAM').toUpperCase();

  return (
    <div className="cmb-root">
      <header className="cmb-topbar">
        <div className="cmb-topbar-left">
          <a href="/workspace" className="cmb-btn cmb-btn-ghost cmb-btn-sm">← Workspace</a>
          <h1 className="cmb-title">Map Ban Control</h1>
        </div>
        <div className="cmb-topbar-right">
          <span className="cmb-live-pill"><span className="cmb-live-dot" /> Live sync</span>
          <label className="cmb-inline-field">
            <span className="cmb-label">Intro Delay (ms)</span>
            <input
              className="cmb-input cmb-num-input"
              type="number"
              min="0"
              max="10000"
              step="50"
              value={state.introDelayMs}
              onChange={(e) => debouncedUpdate({ introDelayMs: Math.max(0, Math.min(10000, Number(e.target.value) || 0)) })}
            />
          </label>
          <button
            type="button"
            className="cmb-btn cmb-btn-ghost cmb-btn-sm"
            onClick={() => update({ animationTrigger: (Number(state.animationTrigger) || 0) + 1 })}
          >
            Animation Reset
          </button>
          <button type="button" className="cmb-btn cmb-btn-sm" onClick={swapTeams}>⇄ Swap Teams</button>
          <button
            type="button"
            className={`cmb-btn cmb-btn-sm ${confirmReset ? 'cmb-btn-danger' : 'cmb-btn-ghost'}`}
            onClick={requestReset}
          >
            {confirmReset ? 'Confirm reset?' : 'Reset Defaults'}
          </button>
        </div>
      </header>

      <div className="cmb-content">
        <section className="cmb-card">
          <div className="cmb-card-head">
            <h2>Background &amp; Sponsor</h2>
            <span className="cmb-muted">Upload a full-screen background and a rotating sponsor logo list.</span>
          </div>
          <div className="cmb-grid cmb-grid-2">
            <div className="cmb-upload-field">
              <span className="cmb-label">Background Image</span>
              <div className="cmb-upload-preview cmb-upload-bg">
                {state.backgroundImage ? (
                  <img src={state.backgroundImage} alt="Background preview" />
                ) : (
                  <span>No background</span>
                )}
              </div>
              <div className="cmb-row">
                <label className="cmb-btn cmb-btn-ghost cmb-btn-sm">
                  Upload Background Image
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      uploadImage(f, 1920, 1080, (url) => update({ backgroundImage: url }));
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="cmb-btn cmb-btn-ghost cmb-btn-sm"
                  onClick={() => update({ backgroundImage: '' })}
                >
                  Reset Background
                </button>
              </div>
            </div>

            <div className="cmb-upload-field">
              <span className="cmb-label">Sponsor Rotation</span>
              <label className="cmb-field">
                <span className="cmb-label">Rotation Interval (seconds)</span>
                <input
                  className="cmb-input cmb-num-input"
                  type="number"
                  min="0.5"
                  max="600"
                  step="0.5"
                  value={state.sponsorIntervalSec}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    update({ sponsorIntervalSec: Number.isFinite(v) && v > 0 ? Math.min(600, Math.max(0.5, v)) : 4 });
                  }}
                />
              </label>
              <span className="cmb-muted">Logos slide down in order. With one logo, it stays on screen.</span>
            </div>
          </div>

          <div className="cmb-sponsor-manager">
            <div className="cmb-row">
              <button type="button" className="cmb-btn cmb-btn-sm" onClick={addSponsor}>+ Add Sponsor</button>
              <span className="cmb-muted">{state.sponsorLogos.length} sponsor{state.sponsorLogos.length === 1 ? '' : 's'}</span>
            </div>
            {state.sponsorLogos.length === 0 ? (
              <div className="cmb-sponsor-empty cmb-muted">No sponsor images. The 52px sponsor bar stays blank.</div>
            ) : (
              <div className="cmb-sponsor-list">
                {state.sponsorLogos.map((item, idx) => (
                  <div className="cmb-sponsor-row" key={item.id || `sponsor-${idx}`}>
                    <span className="cmb-sponsor-index">{idx + 1}</span>
                    <div className="cmb-upload-preview cmb-upload-sponsor cmb-sponsor-thumb">
                      {item.src ? (
                        <img src={item.src} alt={`Sponsor ${idx + 1} preview`} />
                      ) : (
                        <span>No image</span>
                      )}
                    </div>
                    <input
                      className="cmb-input cmb-sponsor-url"
                      value={item.src.startsWith('data:') ? '' : item.src}
                      placeholder={item.src.startsWith('data:') ? 'Uploaded image' : 'Paste image URL'}
                      onChange={(e) => setSponsorSrc(idx, e.target.value)}
                    />
                    <div className="cmb-row cmb-sponsor-actions">
                      <label className="cmb-btn cmb-btn-ghost cmb-btn-sm">
                        Upload
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          hidden
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            uploadImage(f, 544, 112, (url) => setSponsorSrc(idx, url));
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="cmb-btn cmb-btn-ghost cmb-btn-sm"
                        disabled={idx === 0}
                        onClick={() => moveSponsor(idx, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="cmb-btn cmb-btn-ghost cmb-btn-sm"
                        disabled={idx === state.sponsorLogos.length - 1}
                        onClick={() => moveSponsor(idx, 1)}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="cmb-btn cmb-btn-ghost cmb-btn-sm"
                        onClick={() => removeSponsor(idx)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="cmb-card">
          <div className="cmb-card-head">
            <h2>Teams</h2>
            <span className="cmb-muted">Team tags used in the action row and side banners.</span>
          </div>
          <div className="cmb-grid cmb-grid-2">
            <label className="cmb-field">
              <span className="cmb-label">Team 1 Tag</span>
              <input
                className="cmb-input cmb-tag-input"
                value={state.team1.tag}
                maxLength={4}
                onChange={(e) => setTeamTag('team1', e.target.value)}
                placeholder="LEV"
              />
            </label>
            <label className="cmb-field">
              <span className="cmb-label">Team 2 Tag</span>
              <input
                className="cmb-input cmb-tag-input"
                value={state.team2.tag}
                maxLength={4}
                onChange={(e) => setTeamTag('team2', e.target.value)}
                placeholder="XLG"
              />
            </label>
          </div>
          <div className="cmb-accent-row">
            <label className="cmb-field">
              <span className="cmb-label">Accent Purple</span>
              <div className="cmb-row">
                <input
                  type="color"
                  className="cmb-color"
                  value={/^#[0-9a-fA-F]{6}$/.test(state.accent || '') ? state.accent : '#7000ff'}
                  onChange={(e) => update({ accent: e.target.value })}
                  aria-label="Accent purple color"
                />
                <input
                  className="cmb-input cmb-hex-input"
                  value={state.accent}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (/^#[0-9a-fA-F]{6}$/.test(v)) update({ accent: v });
                  }}
                  placeholder="#7000ff"
                  aria-label="Accent purple hex color"
                />
              </div>
            </label>
          </div>
        </section>

        <section className="cmb-card">
          <div className="cmb-card-head">
            <h2>Map Ban Columns</h2>
            <span className="cmb-muted">Seven columns. Set each column type to veto, select, or decider. Select and decider columns show side picks.</span>
          </div>
          <div className="cmb-maps">
            {state.columns.map((col, i) => {
              const type = col.type;
              const showSide = type !== 'veto';
              return (
                <div className="cmb-map-card" key={`col-${i}`}>
                  <div className="cmb-map-head">
                    <span className="cmb-pill">Column {i + 1}</span>
                    <span className="cmb-type-pill">{String(type || 'veto').toUpperCase()}</span>
                  </div>
                  <label className="cmb-field">
                    <span className="cmb-label">Map</span>
                    <select
                      className="cmb-input"
                      value={col.map}
                      onChange={(e) => setColumn(i, { map: e.target.value })}
                    >
                      <option value="">Empty</option>
                      {MB_MAP_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </label>
                  <div className="cmb-row">
                    <label className="cmb-btn cmb-btn-ghost cmb-btn-sm">
                      Upload Map Image
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        hidden
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          uploadImage(f, 420, 300, (url) => setColumn(i, { mapImage: url }));
                        }}
                      />
                    </label>
                    {col.mapImage ? (
                      <button
                        type="button"
                        className="cmb-btn cmb-btn-ghost cmb-btn-sm"
                        onClick={() => setColumn(i, { mapImage: '' })}
                      >
                        Reset Image
                      </button>
                    ) : null}
                  </div>
                  <div className="cmb-grid cmb-grid-2">
                    <label className="cmb-field">
                      <span className="cmb-label">Type</span>
                      <select
                        className="cmb-input"
                        value={col.type}
                        onChange={(e) => {
                          const nextType = e.target.value;
                          const nextAction = nextType === 'veto' ? 'VETO MAP' : nextType === 'select' ? 'SELECT MAP' : 'MAP';
                          setColumn(i, { type: nextType, action: nextAction });
                        }}
                      >
                        <option value="veto">Veto</option>
                        <option value="select">Select</option>
                        <option value="decider">Decider</option>
                      </select>
                    </label>
                    <label className="cmb-field">
                      <span className="cmb-label">Action Label</span>
                      <input
                        className="cmb-input"
                        value={col.action}
                        maxLength={24}
                        onChange={(e) => setColumn(i, { action: e.target.value.toUpperCase() })}
                        placeholder={type === 'veto' ? 'VETO MAP' : type === 'select' ? 'SELECT MAP' : 'MAP'}
                      />
                    </label>
                  </div>
                  <div className="cmb-grid cmb-grid-2">
                    <label className="cmb-field">
                      <span className="cmb-label">Team</span>
                      <select
                        className="cmb-input"
                        value={col.team}
                        onChange={(e) => setColumn(i, { team: e.target.value })}
                      >
                        {MB_TEAM_OPTIONS.map((t) => (
                          <option key={t.value} value={t.value}>{`${t.label} — ${tagOf(t.value)}`}</option>
                        ))}
                      </select>
                    </label>
                    {showSide ? (
                      <label className="cmb-field">
                        <span className="cmb-label">Pick Text</span>
                        <input
                          className="cmb-input"
                          value={col.pickLabel}
                          maxLength={24}
                          onChange={(e) => setColumn(i, { pickLabel: e.target.value.toUpperCase() })}
                          placeholder={`${tagOf(col.team)} PICKS`}
                        />
                      </label>
                    ) : null}
                  </div>
                  {showSide ? (
                    <label className="cmb-field">
                      <span className="cmb-label">Side</span>
                      <select
                        className="cmb-input"
                        value={col.side}
                        onChange={(e) => setColumn(i, { side: e.target.value })}
                      >
                        {MB_SIDE_OPTIONS.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
