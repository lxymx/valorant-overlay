import { useEffect, useRef, useState } from 'react';
import { useSkirmishState } from '../hooks/useSkirmishState';
import { AGENTS } from '../data/agentSelectDefault';
import { SK_WEAPONS } from '../data/skirmishDefault';
import ValorantMark from '../components/ValorantMark';
import './skirmish-fonts.css';
import './control-skirmish.css';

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

function LogoField({ label, value, onPatch, onRemove, onUpload }) {
  return (
    <div className="csk-logo-field">
      <div className="csk-logo-preview">
        {value ? (
          <img src={value} alt={`${label} logo`} />
        ) : (
          <ValorantMark className="csk-valorant-mark" />
        )}
      </div>
      <div className="csk-logo-controls">
        <span className="csk-label">{label}</span>
        <div className="csk-row">
          <label className="csk-btn csk-btn-ghost csk-btn-sm">
            Upload
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) onUpload(file);
              }}
            />
          </label>
          {value ? (
            <button type="button" className="csk-btn csk-btn-ghost csk-btn-sm" onClick={onRemove}>
              Remove
            </button>
          ) : null}
        </div>
        <input
          className="csk-input"
          type="text"
          value={value && !String(value).startsWith('data:') ? value : ''}
          placeholder={value && String(value).startsWith('data:') ? 'Uploaded image' : 'Or paste an image URL...'}
          onChange={(e) => onPatch({ logo: e.target.value }, true)}
          aria-label={`${label} URL`}
        />
      </div>
    </div>
  );
}

function TeamCard({ title, teamKey, team, onPatch, onScore, onLogoUpload }) {
  const isTeam2 = teamKey === 'team2';
  return (
    <div className={`csk-team${isTeam2 ? ' is-team2' : ''}`}>
      <div className="csk-team-head">
        <span className="csk-pill">{title}</span>
      </div>

      <div className="csk-team-identity-row">
        <label className="csk-field">
          <span className="csk-label">Short Tag</span>
          <input
            className="csk-input csk-tag-input"
            value={team.tag}
            maxLength={4}
            onChange={(e) => onPatch({
              tag: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4),
            }, true)}
            placeholder="TAG"
          />
        </label>

        <label className="csk-field">
          <span className="csk-label">Region / Seed Sub-Label</span>
          <input
            className="csk-input"
            value={team.region}
            maxLength={24}
            onChange={(e) => onPatch({ region: e.target.value }, true)}
            placeholder="PAC #1"
          />
        </label>
      </div>

      <LogoField
        label={`${title} Logo`}
        value={team.logo}
        onPatch={onPatch}
        onRemove={() => onPatch({ logo: '' })}
        onUpload={onLogoUpload}
      />

      <div className="csk-field">
        <span className="csk-label">Round Score</span>
        <div className="csk-counter">
          <button type="button" className="csk-counter-btn" onClick={() => onScore(-1)} disabled={team.score <= 0} aria-label={`Decrease ${title} score`}>−</button>
          <span className="csk-counter-value">{team.score}</span>
          <button type="button" className="csk-counter-btn" onClick={() => onScore(1)} disabled={team.score >= 99} aria-label={`Increase ${title} score`}>+</button>
        </div>
      </div>
    </div>
  );
}

export default function ControlSkirmish() {
  const [state, update, reset, debouncedUpdate, hydrated] = useSkirmishState();
  const [confirmReset, setConfirmReset] = useState(false);
  const roundLockRef = useRef(null);
  const roundResetTimerRef = useRef(0);
  const prevRoundSnapRef = useRef(null);

  useEffect(() => {
    if (!hydrated) return;
    const leftPlayers = Array.isArray(state.team1.players) ? state.team1.players : [];
    const rightPlayers = Array.isArray(state.team2.players) ? state.team2.players : [];
    const aliveLeft = leftPlayers.filter((p) => Number(p && p.hp) > 0);
    const aliveRight = rightPlayers.filter((p) => Number(p && p.hp) > 0);
    const snapshot = {
      aliveLeft: aliveLeft.map((p) => ({ id: p.id, showCamera: p.showCamera !== false })),
      aliveRight: aliveRight.map((p) => ({ id: p.id, showCamera: p.showCamera !== false })),
    };
    const prev = prevRoundSnapRef.current;
    prevRoundSnapRef.current = snapshot;
    const totalScore = state.team1.score + state.team2.score;
    if (roundLockRef.current) {
      const lock = roundLockRef.current;
      const rosterChanged = leftPlayers.length !== lock.leftCount || rightPlayers.length !== lock.rightCount;
      const revived = aliveLeft.length > 0 && aliveRight.length > 0;
      const allPlayers = [...leftPlayers, ...rightPlayers];
      const cameraOff = lock.camIds.some((id) => {
        const p = allPlayers.find((pl) => pl.id === id);
        return !p || p.showCamera === false;
      });
      const resetScore = totalScore < lock.awardTotal;
      if (rosterChanged || revived || cameraOff || resetScore) {
        window.clearTimeout(roundResetTimerRef.current);
        roundLockRef.current = null;
      }
      return;
    }
    if (leftPlayers.length === 0 || rightPlayers.length === 0) return;
    if (aliveLeft.length !== 0 && aliveRight.length !== 0) return;
    const leftWins = aliveLeft.length > 0 && aliveRight.length === 0;
    const rightWins = aliveRight.length > 0 && aliveLeft.length === 0;
    if (!leftWins && !rightWins) return;
    const hydratedWin = !prev;
    if (!hydratedWin && (prev.aliveLeft.length === 0 || prev.aliveRight.length === 0)) return;
    const prevLocked = Boolean(prev) && prev.aliveLeft.length === 1 && prev.aliveRight.length === 1
      && prev.aliveLeft[0].showCamera && prev.aliveRight[0].showCamera;
    const camIds = [...aliveLeft, ...aliveRight]
      .filter((p) => p.showCamera !== false)
      .map((p) => p.id);
    if (prevLocked) {
      [prev.aliveLeft[0].id, prev.aliveRight[0].id].forEach((id) => {
        const pl = [...leftPlayers, ...rightPlayers].find((p) => p.id === id);
        if (pl && pl.showCamera !== false && !camIds.includes(id)) camIds.push(id);
      });
    }
    const durationSec = Number(state.roundWinDuration) > 0 ? Number(state.roundWinDuration) : 6;
    roundLockRef.current = {
      leftCount: leftPlayers.length,
      rightCount: rightPlayers.length,
      camIds,
      awardTotal: hydratedWin ? totalScore : totalScore + 1,
    };
    if (!hydratedWin) {
      update((p) => {
        if (leftWins) {
          return { ...p, team1: { ...p.team1, score: Math.min(99, p.team1.score + 1) } };
        }
        return { ...p, team2: { ...p.team2, score: Math.min(99, p.team2.score + 1) } };
      });
    }
    roundResetTimerRef.current = window.setTimeout(() => {
      roundLockRef.current = null;
      update((p) => {
        const left = Array.isArray(p.team1.players) ? p.team1.players : [];
        const right = Array.isArray(p.team2.players) ? p.team2.players : [];
        return {
          ...p,
          team1: { ...p.team1, players: left.map((pl) => ({ ...pl, hp: 100 })) },
          team2: { ...p.team2, players: right.map((pl) => ({ ...pl, hp: 100 })) },
        };
      });
    }, durationSec * 1000 + 220);
  }, [hydrated, state, update]);

  useEffect(() => () => window.clearTimeout(roundResetTimerRef.current), []);
  const totalScore = state.team1.score + state.team2.score;
  const roundNumber = totalScore + 1;

  const setPlayers = (key, players) => update((p) => ({ ...p, [key]: { ...p[key], players } }));
  const addPlayer = (key) => {
    const current = Array.isArray(state[key].players) ? state[key].players : [];
    if (current.length >= 5) return;
    setPlayers(key, [
      ...current,
      { id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: '', agent: '', hp: 100, weapon: 'VANDAL', cameraUrl: '', showCamera: true },
    ]);
  };
  const updatePlayer = (key, id, patch) => {
    const current = Array.isArray(state[key].players) ? state[key].players : [];
    setPlayers(key, current.map((pl) => (pl.id === id ? { ...pl, ...patch } : pl)));
  };
  const removePlayer = (key, id) => {
    const current = Array.isArray(state[key].players) ? state[key].players : [];
    setPlayers(key, current.filter((pl) => pl.id !== id));
  };

  const updateSponsor = (id, patch) => {
    const current = Array.isArray(state.sponsors) ? state.sponsors : [];
    update((p) => ({
      ...p,
      sponsors: current.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };
  const removeSponsor = (id) => {
    const current = Array.isArray(state.sponsors) ? state.sponsors : [];
    update((p) => ({ ...p, sponsors: current.filter((s) => s.id !== id) }));
  };
  const moveSponsor = (idx, dir) => {
    const current = Array.isArray(state.sponsors) ? [...state.sponsors] : [];
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= current.length) return;
    const tmp = current[idx];
    current[idx] = current[nextIdx];
    current[nextIdx] = tmp;
    update((p) => ({ ...p, sponsors: current }));
  };
  const handleSponsorFile = async (id, file) => {
    if (!file) return;
    let url = await fileToDataUrl(file, 1024, 1024).catch(() => '');
    if (!url) {
      url = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onerror = () => resolve('');
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
    }
    if (url) updateSponsor(id, { url });
  };

  const setTeam = (key, patch, deferred = false) => {
    const apply = deferred ? debouncedUpdate : update;
    apply((p) => ({ ...p, [key]: { ...p[key], ...patch } }));
  };

  const setScore = (key, delta) => update((p) => ({
    ...p,
    [key]: { ...p[key], score: Math.max(0, Math.min(99, p[key].score + delta)) },
  }));

  const uploadImage = async (file, maxW, maxH, apply) => {
    if (!file) return;
    const url = await fileToDataUrl(file, maxW, maxH).catch(() => null);
    if (url) apply(url);
  };

  const handleBannerLogoFile = async (file) => {
    if (!file) return;
    if (/svg/i.test(file.type) || /\.svg$/i.test(file.name || '')) {
      const reader = new FileReader();
      reader.onerror = () => {};
      reader.onload = () => {
        const url = String(reader.result || '');
        if (url) update({ roundWinLogo: url });
      };
      reader.readAsDataURL(file);
      return;
    }
    const url = await fileToDataUrl(file, 256, 256).catch(() => null);
    if (url) update({ roundWinLogo: url });
  };

  const swapSides = () => update((p) => ({
    ...p,
    team1: { ...p.team1, side: p.team2.side },
    team2: { ...p.team2, side: p.team1.side },
  }));

  const resetScore = () => update((p) => ({
    ...p,
    team1: { ...p.team1, score: 0 },
    team2: { ...p.team2, score: 0 },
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

  return (
    <div className="csk-root">
      <header className="csk-topbar">
        <div className="csk-topbar-left">
          <a href="/workspace" className="csk-btn csk-btn-ghost csk-btn-sm">← Workspace</a>
          <h1 className="csk-title">Skirmish Control</h1>
        </div>
        <div className="csk-topbar-right">
          <span className="csk-live-pill">{`ROUND ${roundNumber}`}</span>
          <span className={`csk-live-pill${hydrated ? ' is-live' : ''}`}>
            <span className="csk-live-dot" />
            {hydrated ? 'Live sync' : 'Connecting...'}
          </span>
          <button type="button" className="csk-btn csk-btn-ghost csk-btn-sm" onClick={swapSides}>⇄ Swap Sides</button>
          <button type="button" className="csk-btn csk-btn-ghost csk-btn-sm" onClick={resetScore}>Reset Score</button>
          <button
            type="button"
            className={`csk-btn csk-btn-sm${confirmReset ? ' csk-btn-danger' : ' csk-btn-ghost'}`}
            onClick={requestReset}
          >
            {confirmReset ? 'Confirm reset?' : 'Reset Defaults'}
          </button>
        </div>
      </header>

      <div className="csk-content">
        <section className="csk-card">
          <div className="csk-card-head">
            <h2>Teams</h2>
            <span className="csk-muted">Team identity and round score.</span>
          </div>
          <div className="csk-grid csk-grid-2">
            <TeamCard
              title="Team 1"
              teamKey="team1"
              team={state.team1}
              onPatch={(patch, deferred) => setTeam('team1', patch, deferred)}
              onScore={(delta) => setScore('team1', delta)}
              onLogoUpload={(file) => uploadImage(file, 256, 256, (logo) => setTeam('team1', { logo }))}
            />
            <TeamCard
              title="Team 2"
              teamKey="team2"
              team={state.team2}
              onPatch={(patch, deferred) => setTeam('team2', patch, deferred)}
              onScore={(delta) => setScore('team2', delta)}
              onLogoUpload={(file) => uploadImage(file, 256, 256, (logo) => setTeam('team2', { logo }))}
            />
          </div>
        </section>

        <section className="csk-card">
          <div className="csk-card-head">
            <h2>Player Cards</h2>
            <span className="csk-muted">Manual player cards, up to 5 per team. HP 0 dims the card.</span>
          </div>
          <div className="csk-grid csk-grid-2">
            {[['team1', 'Team Left'], ['team2', 'Team Right']].map(([key, label]) => {
              const players = Array.isArray(state[key].players) ? state[key].players : [];
              return (
                <div className="csk-player-team" key={key}>
                  <div className="csk-player-head">
                    <span className="csk-pill">{label}</span>
                    <button
                      type="button"
                      className="csk-btn csk-btn-ghost csk-btn-sm"
                      onClick={() => addPlayer(key)}
                      disabled={players.length >= 5}
                    >
                      Add Player
                    </button>
                  </div>
                  {players.length === 0 ? (
                    <span className="csk-muted">No players added.</span>
                  ) : null}
                  {players.length > 0 ? (
                    <div className="csk-player-active-list">
                      {players.map((player) => (
                        <div className="csk-player-row" key={player.id}>
                          <select
                          className="csk-input"
                          value={player.agent || ''}
                          onChange={(e) => updatePlayer(key, player.id, { agent: e.target.value })}
                          aria-label="Agent"
                        >
                          <option value="">Agent</option>
                          {AGENTS.map((agent) => <option key={agent} value={agent}>{agent}</option>)}
                        </select>
                        <input
                          className="csk-input"
                          value={player.name || ''}
                          maxLength={24}
                          placeholder="Player name"
                          onChange={(e) => updatePlayer(key, player.id, { name: e.target.value })}
                          aria-label="Player name"
                        />
                        <input
                          className="csk-input"
                          type="number"
                          min="0"
                          max="100"
                          value={player.hp ?? 100}
                          onChange={(e) => updatePlayer(key, player.id, { hp: Number(e.target.value) })}
                          aria-label="HP"
                          placeholder="HP"
                        />
                        <select
                          className="csk-input"
                          value={player.weapon || 'VANDAL'}
                          onChange={(e) => updatePlayer(key, player.id, { weapon: e.target.value })}
                          aria-label="Weapon"
                        >
                          {SK_WEAPONS.map((weapon) => <option key={weapon} value={weapon}>{weapon}</option>)}
                        </select>
                        <button
                          type="button"
                          className={player.hp === 0 ? 'csk-btn csk-btn-ghost csk-btn-sm' : 'csk-btn csk-btn-danger csk-btn-sm'}
                          onClick={() => updatePlayer(key, player.id, { hp: player.hp === 0 ? 100 : 0 })}
                        >
                            {player.hp === 0 ? 'Revive' : 'Kill'}
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {players.length > 0 ? (
                    <div className="csk-player-secondary">
                      {players.map((player, idx) => (
                        <div className="csk-player-camera-row" key={player.id}>
                          <span className="csk-player-feed-label">{player.name || `Player ${idx + 1}`}</span>
                          <input
                            className="csk-input"
                            type="text"
                            value={player.cameraUrl || ''}
                            placeholder="VDO.Ninja camera URL"
                            onChange={(e) => updatePlayer(key, player.id, { cameraUrl: e.target.value })}
                            aria-label="Camera URL"
                          />
                          <label className="csk-toggle csk-toggle-sm">
                            <input
                              type="checkbox"
                              checked={player.showCamera !== false}
                              onChange={(e) => updatePlayer(key, player.id, { showCamera: e.target.checked })}
                            />
                            <span className="csk-toggle-track"><span className="csk-toggle-thumb" /></span>
                            <span>Show Camera</span>
                          </label>
                          <button
                            type="button"
                            className="csk-btn csk-btn-ghost csk-btn-sm csk-player-remove-btn"
                            onClick={() => removePlayer(key, player.id)}
                            aria-label={`Remove ${player.name || `Player ${idx + 1}`}`}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        <section className="csk-card">
          <div className="csk-card-head">
            <h2>Sponsors</h2>
            <span className="csk-muted">Multiple rotating sponsor logos.</span>
          </div>
          <div className="csk-sponsor-timing">
            <label className="csk-sponsor-timing-field">
              <span>Display Duration (s)</span>
              <input
                className="csk-input"
                type="number"
                min="0.5"
                step="0.5"
                value={state.sponsorDuration ?? 5}
                onChange={(e) => update({ sponsorDuration: Number(e.target.value) })}
              />
            </label>
            <label className="csk-sponsor-timing-field">
              <span>Fade Gap (s)</span>
              <input
                className="csk-input"
                type="number"
                min="0"
                step="0.1"
                value={state.sponsorGap ?? 1}
                onChange={(e) => update({ sponsorGap: Number(e.target.value) })}
              />
            </label>
            <label className="csk-toggle csk-toggle-sm csk-sponsor-master">
              <input
                type="checkbox"
                checked={state.showSponsors !== false}
                onChange={(e) => update({ showSponsors: e.target.checked })}
              />
              <span className="csk-toggle-track"><span className="csk-toggle-thumb" /></span>
              <span>Show Sponsors</span>
            </label>
            <button
              type="button"
              className="csk-btn csk-btn-ghost csk-btn-sm"
              onClick={() => update((p) => ({
                ...p,
                sponsors: [...(Array.isArray(p.sponsors) ? p.sponsors : []), { id: `sponsor-${Date.now()}`, url: '', enabled: true }],
              }))}
            >
              Add Sponsor
            </button>
          </div>
          {(Array.isArray(state.sponsors) ? state.sponsors : []).map((sp, idx, arr) => (
            <div className="csk-sponsor-row" key={sp.id}>
              <div className="csk-sponsor-thumb">
                {sp.url ? <img src={sp.url} alt="" /> : <span>No image</span>}
              </div>
              <div className="csk-sponsor-controls">
                <input
                  id={`sponsor-file-${sp.id}`}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleSponsorFile(sp.id, e.target.files?.[0])}
                />
                <label htmlFor={`sponsor-file-${sp.id}`} className="csk-btn csk-btn-ghost csk-btn-sm">Upload</label>
                <label className="csk-toggle csk-toggle-sm">
                  <input
                    type="checkbox"
                    checked={sp.enabled !== false}
                    onChange={(e) => updateSponsor(sp.id, { enabled: e.target.checked })}
                  />
                  <span className="csk-toggle-track"><span className="csk-toggle-thumb" /></span>
                  <span>On</span>
                </label>
                <button type="button" className="csk-btn csk-btn-ghost csk-btn-sm" onClick={() => moveSponsor(idx, -1)} disabled={idx === 0}>Up</button>
                <button type="button" className="csk-btn csk-btn-ghost csk-btn-sm" onClick={() => moveSponsor(idx, 1)} disabled={idx === arr.length - 1}>Down</button>
                <button type="button" className="csk-btn csk-btn-danger csk-btn-sm" onClick={() => removeSponsor(sp.id)}>Remove</button>
              </div>
            </div>
          ))}
        </section>

        <section className="csk-card">
          <div className="csk-card-head">
            <h2>Round Win Banner</h2>
            <span className="csk-muted">Backdrop image, banner duration, and banner logo.</span>
          </div>
          <div className="csk-rw-upload">
            <div className={`csk-rw-preview${state.roundWinBackdropImage ? ' has-image' : ''}`}>
              {state.roundWinBackdropImage ? (
                <img src={state.roundWinBackdropImage} alt="Round win backdrop preview" />
              ) : (
                <span>Default dark backdrop</span>
              )}
            </div>
            <div className="csk-rw-upload-controls">
              <div className="csk-row">
                <label className="csk-btn csk-btn-ghost csk-btn-sm">
                  Upload Backdrop Image
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) uploadImage(file, 1465, 370, (url) => update({ roundWinBackdropImage: url }));
                    }}
                  />
                </label>
                {state.roundWinBackdropImage ? (
                  <button
                    type="button"
                    className="csk-btn csk-btn-danger csk-btn-sm"
                    onClick={() => update({ roundWinBackdropImage: '' })}
                  >
                    Clear / Reset
                  </button>
                ) : null}
              </div>
              <p className="csk-rw-help">
                Recommended size: 733 x 185 px (1465 x 370 px for crisp 2x), PNG / JPG / WebP.
              </p>
            </div>
          </div>
          <div className="csk-rw-options">
            <div className="csk-rw-logo-row">
              <div className={`csk-rw-logo-preview${state.roundWinLogo ? ' has-image' : ''}`}>
                {state.roundWinLogo ? (
                  <img src={state.roundWinLogo} alt="Banner logo preview" />
                ) : (
                  <img className="is-default" src="/assets/vct-logo.png" alt="Default VCT logo" />
                )}
              </div>
              <div className="csk-rw-logo-controls">
                <span className="csk-label">Banner Logo</span>
                <div className="csk-row">
                  <label className="csk-btn csk-btn-ghost csk-btn-sm">
                    Upload Logo
                    <input
                      type="file"
                      accept="image/png,image/svg+xml,image/webp"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) handleBannerLogoFile(file);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="csk-btn csk-btn-ghost csk-btn-sm"
                    onClick={() => update({ roundWinLogo: '' })}
                  >
                    Reset to Default VCT Logo
                  </button>
                </div>
                <p className="csk-rw-help">
                  PNG / SVG / WebP with transparency. Shown at 72 x 72 px. Default is the white VCT logo.
                </p>
              </div>
            </div>
            <label className="csk-rw-duration-field">
              <span className="csk-label">Banner Duration (s)</span>
              <input
                className="csk-input"
                type="number"
                min="2"
                max="30"
                step="0.5"
                value={state.roundWinDuration ?? 6}
                onChange={(e) => update({ roundWinDuration: e.target.value === '' ? 6 : Number(e.target.value) })}
              />
            </label>
          </div>
        </section>

        <section className="csk-card">
          <div className="csk-card-head">
            <h2>Header Strip Info</h2>
            <span className="csk-muted">Tournament stage text.</span>
          </div>
          <label className="csk-field">
            <span className="csk-label">Tournament / Stage Text</span>
            <input
              className="csk-input"
              value={state.stage}
              maxLength={80}
              onChange={(e) => debouncedUpdate({ stage: e.target.value })}
              placeholder="VCT STAGE 1"
            />
          </label>
        </section>
      </div>
    </div>
  );
}
