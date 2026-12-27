import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { useMapPickState } from '../hooks/useMapPickState';
import { DEFAULT_MAP_BAN_STYLE } from '../data/mapPickDefault';
import { mapArtPath } from '../data/breakdownDefault';
import './map-pick.css';

const VCT_LOGO = 'https://upload.wikimedia.org/wikipedia/commons/1/1b/VCT_Logo.png';

function readBreakdownTexture() {
  try {
    const raw = localStorage.getItem('bd-state');
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    return typeof parsed?.accentTexture === 'string' ? parsed.accentTexture : '';
  } catch (e) {
    return '';
  }
}

function tagOf(team) {
  return String(team?.tag || 'TEAM').toUpperCase();
}

function mpMapArtPath(mapName) {
  const name = String(mapName || '').toUpperCase();
  if (name === 'SUMMIT') return '/maps/tall/Summit2.webp';
  return mapArtPath(mapName);
}

function wideMapPath(mapName) {
  if (String(mapName || '').toUpperCase() === 'SUMMIT') return mpMapArtPath(mapName);
  return mpMapArtPath(mapName).replace('/maps/tall/', '/maps/wide/');
}

function preloadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    const done = () => resolve();
    img.onload = () => {
      if (img.decode) img.decode().then(done).catch(done);
      else done();
    };
    img.onerror = done;
    img.src = src;
    if (img.complete) {
      if (img.decode) img.decode().then(done).catch(done);
      else done();
    }
  });
}

const LogoTile = memo(function LogoTile({ logo, tag, className }) {
  const [src, setSrc] = useState(logo || VCT_LOGO);
  const [isFallback, setIsFallback] = useState(!logo);
  useEffect(() => {
    setSrc(logo || VCT_LOGO);
    setIsFallback(!logo);
  }, [logo]);
  return (
    <img
      className={`${className}${isFallback ? ' mp-logo-fallback' : ''}`}
      src={src}
      alt={`${tag} logo`}
      onError={(e) => {
        if (e.currentTarget.src !== VCT_LOGO) {
          e.currentTarget.src = VCT_LOGO;
        }
        e.currentTarget.classList.add('mp-logo-fallback');
        setIsFallback(true);
      }}
    />
  );
});

const MpHeader = memo(function MpHeader({ tag1, tag2, subtitle, logo1, logo2 }) {
  return (
    <header className="mp-header">
      <div className="mp-header-content">
        <div className="mp-matchup">
          <LogoTile logo={logo1} tag={tag1} className="mp-team-logo" />
          <div className="mp-matchup-text">
            <span>{tag1}</span>
            <span className="mp-vs">VS</span>
            <span>{tag2}</span>
          </div>
          <LogoTile logo={logo2} tag={tag2} className="mp-team-logo" />
        </div>
        <div className="mp-subtitle">{subtitle}</div>
      </div>
    </header>
  );
});

const MpBans = memo(function MpBans({ bans, team1Tag, team2Tag }) {
  return (
    <div className="mp-bans">
      {bans.map((b, i) => {
        const teamLabel = b.team === 'team2' ? team2Tag : team1Tag;
        return (
          <div className="mp-ban-card" key={`ban-${i}`}>
            <img
              className="mp-ban-art"
              src={wideMapPath(b.map)}
              alt={b.map}
              loading="eager"
              decoding="sync"
              onError={(e) => {
                const fallback = mpMapArtPath(b.map);
                if (!e.currentTarget.src.endsWith(fallback)) {
                  e.currentTarget.src = fallback;
                } else {
                  e.currentTarget.style.visibility = 'hidden';
                }
              }}
            />
            <div className="mp-ban-tint" />
            <div className="mp-ban-text">
              <div className="mp-ban-team">{teamLabel} BAN</div>
              <div className="mp-ban-map">{b.map}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
});

const MpMapColumn = memo(function MpMapColumn({
  mapName,
  defTag,
  pickLabel,
  finished,
  score1,
  score2,
  winnerTag,
  winnerLogo,
  initialFinished,
  introDelayMs,
}) {
  return (
    <div className="mp-map-col">
      <div className="mp-map-art">
        <img
          className="mp-map-img"
          src={wideMapPath(mapName)}
          alt={mapName}
          loading="eager"
          decoding="sync"
          onError={(e) => {
            const fallback = mpMapArtPath(mapName);
            if (!e.currentTarget.src.endsWith(fallback)) {
              e.currentTarget.src = fallback;
            } else {
              e.currentTarget.style.visibility = 'hidden';
            }
          }}
        />
        <div className="mp-map-fade" />
        <div className={`mp-result ${finished ? 'is-visible' : ''} ${initialFinished ? 'is-initial' : ''}`} style={initialFinished ? { animationDelay: `${(introDelayMs || 0) + 1350}ms` } : undefined}>
          <div className="mp-result-label">WINNER</div>
          <LogoTile logo={winnerLogo} tag={winnerTag} className="mp-result-logo" />
          <div className="mp-result-score">{`${score1 || '0'}-${score2 || '0'}`}</div>
        </div>
      </div>
      <div className="mp-map-footer">
        <div className="mp-footer-row">
          <span className="mp-footer-label">DEF</span>
          <span className="mp-footer-value">{defTag}</span>
        </div>
        <div className="mp-footer-row">
          <span className="mp-footer-label">PICK</span>
          <span className="mp-footer-value">{pickLabel}</span>
        </div>
      </div>
    </div>
  );
});

export default function OverlayMapPick({ previewState = null }) {
  const [ownState, , , , hydrated] = useMapPickState();
  const state = previewState || ownState;
  const ready = previewState ? true : hydrated;
  const style = { ...DEFAULT_MAP_BAN_STYLE, ...(state?.style || {}) };
  const [initialFinished, setInitialFinished] = useState(() => (state.maps || []).map((m) => !!m.finished));
  const [introActive, setIntroActive] = useState(false);
  const [bdTexture, setBdTexture] = useState(readBreakdownTexture);
  const rootRef = useRef(null);
  const stateRef = useRef(state);
  const startTokenRef = useRef(0);
  stateRef.current = state;

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'bd-state') setBdTexture(readBreakdownTexture());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const preloadActiveMaps = useCallback(async () => {
    const current = stateRef.current || {};
    const names = new Set();
    (current.maps || []).forEach((m) => { if (m?.map) names.add(String(m.map).toUpperCase()); });
    (current.bans || []).forEach((b) => { if (b?.map) names.add(String(b.map).toUpperCase()); });
    const srcs = new Set();
    names.forEach((name) => {
      srcs.add(wideMapPath(name));
      srcs.add(mpMapArtPath(name));
    });
    const tasks = Array.from(srcs).map((src) => preloadImage(src));
    if (rootRef.current) {
      rootRef.current.querySelectorAll('.mp-map-img, .mp-ban-art').forEach((img) => {
        if (img.decode) tasks.push(img.decode().catch(() => {}));
      });
    }
    if (!tasks.length) return;
    await Promise.race([
      Promise.all(tasks),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
  }, []);

  const startIntro = useCallback(async () => {
    const token = ++startTokenRef.current;
    const currentMaps = (stateRef.current?.maps) || [];
    setInitialFinished(currentMaps.map((m) => !!m.finished));
    if (rootRef.current) {
      rootRef.current.classList.remove('intro-active');
      void rootRef.current.offsetWidth;
    }
    setIntroActive(false);
    await preloadActiveMaps();
    if (token !== startTokenRef.current) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (token !== startTokenRef.current) return;
        setIntroActive(true);
      });
    });
  }, [preloadActiveMaps]);

  const mapSignature = `${state.seriesFormat}:${(state.maps || []).length}`;

  useEffect(() => {
    if (!ready) return;
    startIntro();
  }, [ready, state.animationTrigger, mapSignature, startIntro]);

  if (!ready) return null;

  const customTexture = bdTexture || '';
  const maps = state.maps || [];
  const tag1 = tagOf(state.team1);
  const tag2 = tagOf(state.team2);

  const teamTag = (key) => (key === 'team2' ? tag2 : tag1);

  const bans = (state.bans || []).map((b) => ({ team: b.team, map: b.map }));

  const isBo5 = state.seriesFormat === 'bo5';
  return (
    <div
      ref={rootRef}
      className={`mp-root ${isBo5 ? 'mp-format-bo5' : ''}${introActive ? ' intro-active' : ''}`}
      data-bg={state.showBackground !== false ? 'on' : 'off'}
      data-texture={customTexture ? 'custom' : 'default'}
      style={{
        '--accent-color': style.accent,
        '--accent-texture': customTexture ? `url("${customTexture}")` : 'none',
        '--mp-intro-delay': `${state.introDelayMs || 0}ms`,
      }}
    >
      {state.showBackground !== false && <div className="mp-backdrop" aria-hidden="true" />}

      <div className="mp-card">
        <MpHeader tag1={tag1} tag2={tag2} subtitle={state.subtitle} logo1={state.team1.logo} logo2={state.team2.logo} />

        <div className="mp-accent" aria-hidden="true">
          <div className="mp-accent-top" />
          <div className="mp-accent-band">
            <div className="mp-accent-col mp-accent-col-label">
              <span>BANS</span>
            </div>
            {maps.map((m, i) => (
              <div className="mp-accent-col" key={`head-${i}`}>
                <span>{m.map}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mp-body">
          <MpBans bans={bans} team1Tag={tag1} team2Tag={tag2} />

          {maps.map((m, i) => {
            const winnerTag = teamTag(m.winner);
            const winnerLogo = m.winner === 'team2' ? state.team2.logo : state.team1.logo;
            const pickLabel = m.pick === 'decider' ? 'DECIDER' : teamTag(m.pick);
            return (
              <MpMapColumn
                key={`map-${i}`}
                mapName={m.map}
                defTag={teamTag(m.def)}
                pickLabel={pickLabel}
                finished={m.finished}
                score1={m.score1}
                score2={m.score2}
                winnerTag={winnerTag}
                winnerLogo={winnerLogo}
                initialFinished={initialFinished[i]}
                introDelayMs={state.introDelayMs}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
