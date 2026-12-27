import { useEffect, useState } from 'react';
import { useMapPickState } from '../hooks/useMapPickState';
import { DEFAULT_MAP_BAN_STYLE, MP_MAP_OPTIONS, MP_TEAM_OPTIONS } from '../data/mapPickDefault';
import './control-map-pick.css';

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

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

function ColorControl({ label, value, defaultValue, onChange, extra = null }) {
  const [draft, setDraft] = useState(HEX_RE.test(value || '') ? value : defaultValue);
  useEffect(() => {
    setDraft(HEX_RE.test(value || '') ? value : defaultValue);
  }, [value, defaultValue]);
  const pickerValue = HEX_RE.test(value || '') ? value : defaultValue;
  return (
    <div className="cmp-color-control">
      <div className="cmp-color-control-head">
        <span className="cmp-label">{label}</span>
        <button type="button" className="cmp-btn cmp-btn-ghost cmp-btn-sm" onClick={() => onChange(defaultValue)}>Reset</button>
      </div>
      <div className="cmp-color-row">
        <input
          type="color"
          className="cmp-color"
          value={pickerValue}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} color picker`}
        />
        <input
          className="cmp-input cmp-hex-input"
          value={draft}
          maxLength={7}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            if (HEX_RE.test(next)) onChange(next);
          }}
          onBlur={() => {
            if (!HEX_RE.test(draft)) setDraft(pickerValue);
          }}
          placeholder={defaultValue}
          aria-label={`${label} hex color`}
        />
      </div>
      {extra}
    </div>
  );
}

function OpacityControl({ label, value, defaultValue, onChange }) {
  const safeValue = Number.isFinite(Number(value)) ? Number(value) : defaultValue;
  return (
    <div className="cmp-opacity-row">
      <span className="cmp-label">{label}</span>
      <input
        className="cmp-range"
        type="range"
        min="0"
        max="1"
        step="0.01"
        value={safeValue}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
      />
      <span className="cmp-value-pill">{Math.round(safeValue * 100)}%</span>
      <button type="button" className="cmp-btn cmp-btn-ghost cmp-btn-sm" onClick={() => onChange(defaultValue)}>Reset</button>
    </div>
  );
}

function ImageAssetField({
  label,
  hint,
  value,
  previewClassName = '',
  urlPlaceholder = 'Paste image URL',
  onChange,
  onUpload,
  onRemove,
  extra = null,
}) {
  const src = String(value || '');
  const isData = src.startsWith('data:');
  return (
    <div className="cmp-upload-field">
      <span className="cmp-label">{label}</span>
      {hint ? <span className="cmp-muted">{hint}</span> : null}
      <div className={`cmp-upload-preview ${previewClassName}`.trim()}>
        {src ? (
          <img src={src} alt={`${label} preview`} />
        ) : (
          <span>No image</span>
        )}
      </div>
      <input
        className="cmp-input"
        value={src && !isData ? src : ''}
        placeholder={isData ? 'Uploaded image' : urlPlaceholder}
        onChange={(e) => onChange(e.target.value)}
        aria-label={`${label} URL`}
      />
      <div className="cmp-row cmp-wrap">
        <label className="cmp-btn cmp-btn-ghost cmp-btn-sm">
          Upload
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) onUpload(f);
            }}
          />
        </label>
        <button
          type="button"
          className="cmp-btn cmp-btn-ghost cmp-btn-sm"
          onClick={onRemove}
          disabled={!src}
        >
          Remove
        </button>
      </div>
      {extra}
    </div>
  );
}

function SequenceCard({ position, kind, title, meta, children }) {
  const badge = kind === 'ban' ? 'BAN' : kind === 'pick' ? 'PICK' : 'DECIDER';
  return (
    <article className={`cmp-seq-card is-${kind}`}>
      <div className="cmp-seq-head">
        <span className="cmp-seq-number">{position}</span>
        <div className="cmp-seq-title-wrap">
          <h3 className="cmp-seq-title">{title}</h3>
          <span className="cmp-seq-meta">{meta}</span>
        </div>
        <span className={`cmp-seq-type is-${kind}`}>{badge}</span>
      </div>
      <div className="cmp-seq-body">{children}</div>
    </article>
  );
}

function VetoSequence({ state, tagOf, setBan, setMapCol, debouncedUpdate }) {
  const isBo5 = state.seriesFormat === 'bo5';
  const sequence = isBo5
    ? [
      { key: 'ban-1', kind: 'ban', index: 0, title: 'Ban 1', meta: 'VETO' },
      { key: 'ban-2', kind: 'ban', index: 1, title: 'Ban 2', meta: 'VETO' },
      { key: 'pick-1', kind: 'pick', index: 0, title: 'Pick 1', meta: 'Map 1' },
      { key: 'pick-2', kind: 'pick', index: 1, title: 'Pick 2', meta: 'Map 2' },
      { key: 'pick-3', kind: 'pick', index: 2, title: 'Pick 3', meta: 'Map 3' },
      { key: 'pick-4', kind: 'pick', index: 3, title: 'Pick 4', meta: 'Map 4' },
      { key: 'decider', kind: 'decider', index: 4, title: 'Decider', meta: 'Map 5' },
    ]
    : [
      { key: 'ban-1', kind: 'ban', index: 0, title: 'Ban 1', meta: 'VETO' },
      { key: 'ban-2', kind: 'ban', index: 1, title: 'Ban 2', meta: 'VETO' },
      { key: 'pick-1', kind: 'pick', index: 0, title: 'Pick 1', meta: 'Map 1' },
      { key: 'pick-2', kind: 'pick', index: 1, title: 'Pick 2', meta: 'Map 2' },
      { key: 'ban-3', kind: 'ban', index: 2, title: 'Ban 3', meta: 'VETO' },
      { key: 'ban-4', kind: 'ban', index: 3, title: 'Ban 4', meta: 'VETO' },
      { key: 'decider', kind: 'decider', index: 2, title: 'Decider', meta: 'Map 3' },
    ];

  const setScore = (index, field, value) => debouncedUpdate((p) => ({
    ...p,
    maps: p.maps.map((m, i) => (i === index ? { ...m, [field]: value } : m)),
  }));

  const renderCard = (item, position) => {
    if (item.kind === 'ban') {
      const ban = state.bans[item.index] || { team: 'team1', map: '' };
      return (
        <SequenceCard key={item.key} position={position} kind="ban" title={item.title} meta={item.meta}>
          <div className="cmp-grid cmp-grid-2">
            <label className="cmp-field">
              <span className="cmp-label">Team</span>
              <select
                className="cmp-input"
                value={ban.team}
                onChange={(e) => setBan(item.index, { team: e.target.value })}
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
                value={ban.map}
                onChange={(e) => setBan(item.index, { map: e.target.value })}
              >
                <option value="">None</option>
                {MP_MAP_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
          </div>
        </SequenceCard>
      );
    }

    const m = state.maps[item.index] || state.maps[0];
    const isDecider = item.kind === 'decider';
    const atk = m.def === 'team2' ? 'team1' : 'team2';
    return (
      <SequenceCard
        key={item.key}
        position={position}
        kind={isDecider ? 'decider' : 'pick'}
        title={item.title}
        meta={item.meta}
      >
        <div className="cmp-field">
          <span className="cmp-label">Status</span>
          <div className="cmp-radio-group" role="group" aria-label={`${item.title} match status`}>
            <label className={`cmp-radio ${m.finished ? '' : 'active'}`}>
              <input
                type="radio"
                name={`status-${item.key}`}
                checked={!m.finished}
                onChange={() => setMapCol(item.index, { finished: false })}
              />
              Upcoming / Live
            </label>
            <label className={`cmp-radio ${m.finished ? 'active' : ''}`}>
              <input
                type="radio"
                name={`status-${item.key}`}
                checked={m.finished}
                onChange={() => setMapCol(item.index, { finished: true })}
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
            onChange={(e) => setMapCol(item.index, { map: e.target.value })}
          >
            <option value="">None</option>
            {MP_MAP_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
          </select>
        </label>

        <div className={isDecider ? 'cmp-field' : 'cmp-grid cmp-grid-2'}>
          <label className="cmp-field">
            <span className="cmp-label">Picked By</span>
            {isDecider ? (
              <select className="cmp-input" value="decider" disabled>
                <option value="decider">Decider</option>
              </select>
            ) : (
              <select
                className="cmp-input"
                value={m.pick}
                onChange={(e) => setMapCol(item.index, { pick: e.target.value })}
              >
                <option value="">None</option>
                {MP_TEAM_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>{`${t.label} — ${tagOf(t.value)}`}</option>
                ))}
                <option value="decider">Decider</option>
              </select>
            )}
          </label>
          <label className="cmp-field">
            <span className="cmp-label">Starts DEF</span>
            <select
              className="cmp-input"
              value={m.def}
              onChange={(e) => setMapCol(item.index, { def: e.target.value })}
            >
              <option value="">None</option>
              {MP_TEAM_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>{`${t.label} — ${tagOf(t.value)}`}</option>
              ))}
            </select>
          </label>
        </div>

        {m.def ? (
          <div className="cmp-row cmp-wrap">
            <span className="cmp-pill">{`${tagOf(m.def)} DEF`}</span>
            <span className="cmp-muted">{`${tagOf(atk)} ATK`}</span>
          </div>
        ) : (
          <span className="cmp-muted">Not picked yet</span>
        )}

        {m.finished ? (
          <>
            <div className="cmp-grid cmp-grid-2">
              <label className="cmp-field">
                <span className="cmp-label">Team 1 Score</span>
                <input
                  className="cmp-input"
                  type="number"
                  min="0"
                  max="99"
                  value={m.score1}
                  onChange={(e) => setScore(item.index, 'score1', e.target.value)}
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
                  onChange={(e) => setScore(item.index, 'score2', e.target.value)}
                  placeholder="0"
                />
              </label>
            </div>
            <label className="cmp-field">
              <span className="cmp-label">Winner</span>
              <select
                className="cmp-input"
                value={m.winner}
                onChange={(e) => setMapCol(item.index, { winner: e.target.value })}
              >
                {MP_TEAM_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>{`${t.label} — ${tagOf(t.value)}`}</option>
                ))}
              </select>
            </label>
          </>
        ) : null}
      </SequenceCard>
    );
  };

  return (
    <section className="cmp-card">
      <div className="cmp-card-head">
        <h2>Map Veto Sequence</h2>
        <span className="cmp-muted">Numbered cards follow the same left-to-right order as the lower overlay.</span>
      </div>
      <div className="cmp-sequence">
        {sequence.map((item, idx) => renderCard(item, idx + 1))}
      </div>
    </section>
  );
}

export default function ControlMapPick() {
  const [state, update, reset, debouncedUpdate] = useMapPickState();
  const [confirmReset, setConfirmReset] = useState(false);
  const [activeTab, setActiveTab] = useState('matchup');
  const style = state.style || DEFAULT_MAP_BAN_STYLE;

  const setStyle = (patch) => update((p) => ({
    ...p,
    style: { ...(p.style || DEFAULT_MAP_BAN_STYLE), ...patch },
  }));

  const setStyleDebounced = (patch) => debouncedUpdate((p) => ({
    ...p,
    style: { ...(p.style || DEFAULT_MAP_BAN_STYLE), ...patch },
  }));

  const patchSponsors = (fn, deferred = false) => {
    const apply = deferred ? debouncedUpdate : update;
    apply((p) => ({
      ...p,
      style: {
        ...(p.style || DEFAULT_MAP_BAN_STYLE),
        sponsorLogos: fn((p.style || DEFAULT_MAP_BAN_STYLE).sponsorLogos || []),
      },
    }));
  };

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

  const addSponsor = () => patchSponsors((list) => ([
    ...list,
    { id: `sponsor-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, src: '' },
  ]));

  const setSponsorSrc = (index, src, deferred = false) => patchSponsors(
    (list) => list.map((item, i) => (i === index ? { ...item, src } : item)),
    deferred,
  );

  const removeSponsor = (index) => patchSponsors(
    (list) => list.filter((_, i) => i !== index),
  );

  const moveSponsor = (index, dir) => patchSponsors((list) => {
    const target = index + dir;
    if (target < 0 || target >= list.length) return list;
    const next = [...list];
    const item = next[index];
    next[index] = next[target];
    next[target] = item;
    return next;
  });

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
    <div className="cmp-root">
      <header className="cmp-topbar">
        <div className="cmp-topbar-left">
          <a href="/workspace" className="cmp-btn cmp-btn-ghost cmp-btn-sm">← Workspace</a>
          <h1 className="cmp-title">Map Pick Control</h1>
        </div>
        <div className="cmp-topbar-right">
          <span className="cmp-live-pill"><span className="cmp-live-dot" /> Live sync</span>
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
            className="cmp-btn cmp-btn-ghost cmp-btn-sm"
            onClick={() => update({ animationTrigger: (Number(state.animationTrigger) || 0) + 1 })}
          >
            Animation Reset
          </button>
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
        <div className="cmp-tabs" role="tablist" aria-label="Map Pick Control tabs">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'matchup'}
            className={`cmp-tab ${activeTab === 'matchup' ? 'active' : ''}`}
            onClick={() => setActiveTab('matchup')}
          >
            Matchup &amp; Picks
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'style'}
            className={`cmp-tab ${activeTab === 'style' ? 'active' : ''}`}
            onClick={() => setActiveTab('style')}
          >
            Style &amp; Assets
          </button>
        </div>

        {activeTab === 'matchup' ? (
          <>
            <section className="cmp-card">
              <div className="cmp-card-head">
                <h2>Header &amp; Matchup</h2>
                <span className="cmp-muted">Subtitle, accent color and team branding.</span>
              </div>
                              <div className="cmp-head-top">
                  <div className="cmp-head-subtitle">
                    <label className="cmp-field">
                      <span className="cmp-label">Subtitle</span>
                      <input
                        className="cmp-input"
                        value={state.subtitle}
                        onChange={(e) => debouncedUpdate({ subtitle: e.target.value.toUpperCase() })}
                        placeholder="MAP RESULT"
                      />
                    </label>
                  </div>
              </div>
              <div className="cmp-team-grid">
                <TeamFields title="Team 1" team={state.team1} onPatch={(patch) => setTeam('team1', patch)} />
                <TeamFields title="Team 2" team={state.team2} onPatch={(patch) => setTeam('team2', patch)} />
              </div>
            </section>

            <VetoSequence
              state={state}
              tagOf={tagOf}
              setBan={setBan}
              setMapCol={setMapCol}
              debouncedUpdate={debouncedUpdate}
            />
          </>
        ) : (
          <>
            <section className="cmp-card">
              <div className="cmp-card-head">
                <h2>Color Controls</h2>
                <span className="cmp-muted">Colors for the lower map-ban overlay.</span>
              </div>
              <div className="cmp-style-grid">
                <ColorControl
                  label="Accent Color"
                  value={style.accent}
                  defaultValue={DEFAULT_MAP_BAN_STYLE.accent}
                  onChange={(accent) => setStyle({ accent })}
                />
                <ColorControl
                  label="Top Header Background"
                  value={style.headerBg}
                  defaultValue={DEFAULT_MAP_BAN_STYLE.headerBg}
                  onChange={(headerBg) => setStyle({ headerBg })}
                />
                <ColorControl
                  label="Map Content Box Fallback Background"
                  value={style.boxBg}
                  defaultValue={DEFAULT_MAP_BAN_STYLE.boxBg}
                  onChange={(boxBg) => setStyle({ boxBg })}
                />
                <ColorControl
                  label="Bottom Sponsor Bar Background"
                  value={style.sponsorBarBg}
                  defaultValue={DEFAULT_MAP_BAN_STYLE.sponsorBarBg}
                  onChange={(sponsorBarBg) => setStyle({ sponsorBarBg })}
                />
                <ColorControl
                  label="Map Name Text Color"
                  value={style.mapNameColor}
                  defaultValue={DEFAULT_MAP_BAN_STYLE.mapNameColor}
                  onChange={(mapNameColor) => setStyle({ mapNameColor })}
                />
                <ColorControl
                  label="Ban Dim Overlay Color"
                  value={style.dimColor}
                  defaultValue={DEFAULT_MAP_BAN_STYLE.dimColor}
                  onChange={(dimColor) => setStyle({ dimColor })}
                  extra={(
                    <OpacityControl
                      label="Opacity"
                      value={style.dimOpacity}
                      defaultValue={DEFAULT_MAP_BAN_STYLE.dimOpacity}
                      onChange={(dimOpacity) => setStyle({ dimOpacity })}
                    />
                  )}
                />
              </div>
            </section>

            <section className="cmp-card">
              <div className="cmp-card-head">
                <h2>Background Image Controls</h2>
                <span className="cmp-muted">Header texture and Decider watermark.</span>
              </div>
              <div className="cmp-style-grid">
                <ImageAssetField
                  label="Header / Strip Background Texture or Image"
                  hint="Optional texture across the 60px column headers. Recommended size: 1470 x 60 px (spans all 7 columns seamlessly)."
                  value={style.headerTexture}
                  previewClassName="is-strip is-cover"
                  onChange={(headerTexture) => setStyleDebounced({ headerTexture })}
                  onUpload={(f) => uploadImage(f, 1470, 60, (url) => setStyle({ headerTexture: url }))}
                  onRemove={() => setStyle({ headerTexture: '' })}
                  extra={(
                    <OpacityControl
                      label="Texture Opacity"
                      value={style.headerTextureOpacity}
                      defaultValue={DEFAULT_MAP_BAN_STYLE.headerTextureOpacity}
                      onChange={(headerTextureOpacity) => setStyle({ headerTextureOpacity })}
                    />
                  )}
                />
                <ImageAssetField
                  label="Decider Logo"
                  hint="Watermark shown in the Decider column when no map is selected. Default is the purple VCT logo."
                  value={style.deciderLogo}
                  onChange={(deciderLogo) => setStyleDebounced({ deciderLogo })}
                  onUpload={(f) => uploadImage(f, 512, 512, (url) => setStyle({ deciderLogo: url }))}
                  onRemove={() => setStyle({ deciderLogo: '' })}
                />
              </div>
            </section>

            <section className="cmp-card">
              <div className="cmp-card-head">
                <h2>Sponsor Logos</h2>
                <span className="cmp-muted">All uploaded sponsor logos display side-by-side in the 52px sponsor bar.</span>
              </div>
              <div className="cmp-sponsor-manager">
                <div className="cmp-row cmp-wrap">
                  <button type="button" className="cmp-btn cmp-btn-sm" onClick={addSponsor}>+ Add Sponsor</button>
                  <span className="cmp-muted">{style.sponsorLogos.length} sponsor{style.sponsorLogos.length === 1 ? '' : 's'}</span>
                </div>
                {style.sponsorLogos.length === 0 ? (
                  <div className="cmp-sponsor-empty cmp-muted">No sponsor images. The 52px sponsor bar stays blank.</div>
                ) : (
                  <div className="cmp-sponsor-list">
                    {style.sponsorLogos.map((item, idx) => {
                      const src = String(item.src || '');
                      const isData = src.startsWith('data:');
                      return (
                        <div className="cmp-sponsor-row" key={item.id || `sponsor-${idx}`}>
                          <span className="cmp-sponsor-index">{idx + 1}</span>
                          <div className="cmp-upload-preview cmp-sponsor-thumb">
                            {src ? (
                              <img src={src} alt={`Sponsor ${idx + 1} preview`} />
                            ) : (
                              <span>No image</span>
                            )}
                          </div>
                          <input
                            className="cmp-input cmp-sponsor-url"
                            value={src && !isData ? src : ''}
                            placeholder={isData ? 'Uploaded image' : 'Paste image URL'}
                            onChange={(e) => setSponsorSrc(idx, e.target.value, true)}
                            aria-label={`Sponsor ${idx + 1} URL`}
                          />
                          <div className="cmp-row cmp-sponsor-actions">
                            <label className="cmp-btn cmp-btn-ghost cmp-btn-sm">
                              Upload
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                hidden
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  e.target.value = '';
                                  if (f) uploadImage(f, 544, 112, (url) => setSponsorSrc(idx, url));
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              className="cmp-btn cmp-btn-ghost cmp-btn-sm"
                              disabled={idx === 0}
                              onClick={() => moveSponsor(idx, -1)}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className="cmp-btn cmp-btn-ghost cmp-btn-sm"
                              disabled={idx === style.sponsorLogos.length - 1}
                              onClick={() => moveSponsor(idx, 1)}
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              className="cmp-btn cmp-btn-ghost cmp-btn-sm"
                              onClick={() => removeSponsor(idx)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
