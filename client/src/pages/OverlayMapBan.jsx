import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMapPickState } from '../hooks/useMapPickState';
import { DEFAULT_MAP_BAN_STYLE } from '../data/mapPickDefault';
import { mapArtPath } from '../data/breakdownDefault';
import './map-ban.css';

function tagOf(team) {
  return String(team?.tag || 'TEAM').toUpperCase();
}

function hexToRgb(hex) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!match) return '15, 16, 22';
  const num = parseInt(match[1], 16);
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

function mbMapArtPath(mapName) {
  const name = String(mapName || '').toUpperCase();
  if (name === 'SUMMIT') return '/maps/tall/Summit2.webp';
  return mapArtPath(mapName);
}

function wideMapPath(mapName) {
  if (String(mapName || '').toUpperCase() === 'SUMMIT') return mbMapArtPath(mapName);
  return mbMapArtPath(mapName).replace('/maps/tall/', '/maps/wide/');
}

function buildMapPickColumns(mapPick, teamTag, teamLogo) {
  const bans = Array.isArray(mapPick?.bans) ? mapPick.bans : [];
  const maps = Array.isArray(mapPick?.maps) ? mapPick.maps : [];

  const banColumn = (ban) => {
    const team = ban?.team === 'team2' ? 'team2' : 'team1';
    return {
      map: String(ban?.map || '').toUpperCase(),
      mapImage: '',
      type: 'veto',
      action: 'VETO MAP',
      team,
      side: '',
      pickLabel: '',
      logo: teamLogo(team),
      logoAlt: `${teamTag(team)} logo`,
    };
  };

  const mapColumn = (m, forcedType = null) => {
    const type = forcedType || (m?.pick === 'decider' ? 'decider' : 'select');
    const pickTeam = m?.pick === 'team1' || m?.pick === 'team2' ? m.pick : null;
    const colDef = m?.def === 'team2' ? 'team2' : m?.def === 'team1' ? 'team1' : null;
    const defTeam = colDef;
    const atkTeam = defTeam === 'team1' ? 'team2' : 'team1';
    return {
      map: String(m?.map || '').toUpperCase(),
      mapImage: '',
      type,
      action: type === 'decider' ? 'MAP' : 'SELECT MAP',
      team: pickTeam || defTeam,
      side: defTeam ? `${teamTag(atkTeam)} ATK` : '',
      pickLabel: defTeam ? `${teamTag(defTeam)} DEF` : '',
      pickTeam,
      defTeam,
      atkTeam,
      hasSide: colDef === 'team1' || colDef === 'team2',
      rawDef: m?.def,
      rawDefNorm: String(m?.def || '').trim().toLowerCase(),
      logo: pickTeam ? teamLogo(pickTeam) : '',
      logoAlt: pickTeam ? `${teamTag(pickTeam)} logo` : '',
    };
  };

  if (mapPick?.seriesFormat === 'bo5') {
    return [...bans.map(banColumn), ...maps.map((m) => mapColumn(m))];
  }

  return [
    banColumn(bans[0]),
    banColumn(bans[1]),
    mapColumn(maps[0], 'select'),
    mapColumn(maps[1], 'select'),
    banColumn(bans[2]),
    banColumn(bans[3]),
    mapColumn(maps[2], 'decider'),
  ];
}

const MapArt = memo(function MapArt({ src, alt, fallback, onAnimationEnd }) {
  return (
    <img
      className="mb-map-img"
      src={src}
      alt={alt}
      loading="eager"
      decoding="sync"
      onAnimationEnd={onAnimationEnd}
      onError={(e) => {
        if (fallback && !e.currentTarget.src.endsWith(fallback)) {
          e.currentTarget.src = fallback;
        } else {
          e.currentTarget.style.visibility = 'hidden';
        }
      }}
    />
  );
});

const VetoIcon = memo(function VetoIcon() {
  return (
    <svg className="mb-veto-icon" viewBox="0 0 94 94" width="130" height="130" aria-hidden="true">
      <circle cx="47" cy="47" r="35" fill="none" stroke="currentColor" strokeWidth="6" />
      <line x1="22" y1="22" x2="72" y2="72" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
});

const TeamWatermark = memo(function TeamWatermark({ src, alt, decider = false }) {
  if (!src) return null;
  if (decider) {
    return (
      <div className="mb-team-watermark is-decider" aria-hidden="true">
        <div className="mb-decider-logo" style={{ '--mb-decider-logo': `url("${src}")` }} />
      </div>
    );
  }
  return (
    <div className="mb-team-watermark" aria-hidden="true">
      <img src={src} alt={alt} />
    </div>
  );
});

const SponsorBar = memo(function SponsorBar({ sponsors }) {
  const items = (sponsors || []).filter((item) => item && item.src);
  if (!items.length) return null;
  return (
    <div className="mb-sponsor-row">
      {items.map((item, idx) => (
        <img key={item.id || `sponsor-${idx}`} className="mb-sponsor-logo" src={item.src} alt="Sponsor" />
      ))}
    </div>
  );
});

function colRevealSig(col) {
  if (!col || !(col.map || col.mapImage)) return null;
  const imgKey = col.mapImage ? `:${col.mapImage.length}:${col.mapImage.slice(-24)}` : '';
  return `${col.map || 'CUSTOM'}${imgKey}`;
}

const BanColumns = memo(function BanColumns({ columns, teamTag, stateReady, deciderLogo, headerTexture, headerTextureOpacity }) {
  const [modes, setModes] = useState(() => columns.map(() => ({ kind: 'intro', seq: 0 })));
  const [sideReady, setSideReady] = useState(() => columns.map(() => false));
  const prevSigsRef = useRef(null);

  useLayoutEffect(() => {
    if (!stateReady) return;
    const sigs = columns.map(colRevealSig);
    const prev = prevSigsRef.current;
    prevSigsRef.current = sigs;
    if (!prev) return;
    const triggered = [];
    sigs.forEach((sig, i) => {
      if (sig && sig !== prev[i]) triggered.push(i);
    });
    if (!triggered.length) return;
    setModes((prevModes) => {
      const next = [...prevModes];
      triggered.forEach((i) => {
        const cur = next[i] || { kind: 'intro', seq: 0 };
        next[i] = { kind: 'live', seq: cur.seq + 1 };
      });
      return next;
    });
    setSideReady((prevReady) => {
      const next = [...prevReady];
      triggered.forEach((i) => {
        next[i] = false;
      });
      return next;
    });
  }, [columns, stateReady]);

  const clearLive = (i) => {
    setModes((prevModes) => {
      const cur = prevModes[i];
      if (!cur || cur.kind !== 'live') return prevModes;
      const next = [...prevModes];
      next[i] = { kind: 'static', seq: cur.seq };
      return next;
    });
  };

  const markSideReady = (i) => {
    setSideReady((prev) => {
      if (prev[i]) return prev;
      const next = [...prev];
      next[i] = true;
      return next;
    });
  };

  return (
    <div className="mb-map-row">
      {columns.map((col, i) => {
        const isVeto = col.type === 'veto';
        const isDecider = col.type === 'decider';
        const isSelect = col.type === 'select';
        const hasMap = !!(col.map || col.mapImage);
        const mapSrc = col.mapImage || wideMapPath(col.map);
        const fallback = col.map ? mbMapArtPath(col.map) : '';
        const line1 = isDecider ? 'DECIDER' : teamTag(col.team);
        const line2 = col.action || (isVeto ? 'VETO MAP' : isSelect ? 'SELECT MAP' : 'MAP');
        const pickLine = col.pickLabel || `${teamTag(col.team)} PICKS`;
        const sidePickText = col.pickTeam
          ? `${teamTag(col.pickTeam)} PICKS ${col.pickTeam === col.defTeam ? 'DEFENSE' : 'ATTACK'}`
          : `${teamTag(col.defTeam || col.team)} PICKS DEFENSE`;
        const watermark = <TeamWatermark src={isDecider ? deciderLogo : col.logo} alt={isDecider ? 'Decider logo' : col.logoAlt} decider={isDecider} />;
        const mode = modes[i] || { kind: 'static', seq: 0 };
        const animClass = mode.kind === 'intro' ? ' is-intro-anim' : mode.kind === 'live' ? ' is-live-anim' : '';
        const onContentAnimEnd = (e) => {
          if (mode.kind !== 'live') return;
          if (isVeto ? e.animationName === 'mapBanIconBlink' : e.animationName === 'mapPanLeftToCenter') clearLive(i);
        };

        return (
          <div
            className={`mb-col${isVeto ? ' is-veto' : ''}${isSelect ? ' is-select' : ''}${isDecider ? ' is-decider' : ''}${hasMap ? ' has-map' : ' is-empty'}`}
            key={`col-${i}`}
          >
            <div className="mb-col-header">
              <div className="mb-header-bg-layer" style={{ left: `-${i * 210}px` }} aria-hidden="true">
                {headerTexture ? <img className="mb-header-bg-image" src={headerTexture} alt="" /> : null}
              </div>
              <span className="mb-col-team">{line1}</span>
              <span className="mb-col-action">{line2}</span>
            </div>

            {isVeto ? (
              <div
                className={`mb-col-content mb-veto-content${hasMap ? '' : ' is-pending'}${animClass}`}
                key={`veto-${i}-${col.map || 'CUSTOM'}-${mode.seq}`}
                onAnimationEnd={onContentAnimEnd}
              >
                {watermark}
                {hasMap ? (
                  <>
                    <MapArt src={mapSrc} alt={col.map || 'Map'} fallback={fallback} onAnimationEnd={() => markSideReady(i)} />
                    <div className="mb-veto-scrim" />
                    {col.map ? <div className="mb-map-name">{col.map}</div> : null}
                    <div className="mb-veto-overlay">
                      <VetoIcon />
                    </div>
                  </>
                ) : null}
              </div>
            ) : isDecider && !hasMap ? (
              <div className="mb-col-content mb-decider-content is-pending">
                {watermark}
              </div>
            ) : (
              <div
                className={`mb-col-content mb-pick-content${animClass}`}
                key={`pick-${i}-${col.map || 'CUSTOM'}-${mode.seq}`}
                onAnimationEnd={onContentAnimEnd}
              >
                {watermark}
                {hasMap ? (
                  <>
                    <MapArt src={mapSrc} alt={col.map || 'Map'} fallback={fallback} onAnimationEnd={() => markSideReady(i)} />
                    <div className="mb-select-scrim" />
                    {col.map ? <div className="mb-map-name">{col.map}</div> : null}
                  </>
                ) : null}
                {hasMap && (col.rawDefNorm === 'team1' || col.rawDefNorm === 'team2') && sideReady[i] ? (
                  <div className="mb-side-pick">
                    <span>{sidePickText.replace(/ (ATTACK|DEFENSE)$/, '\n$1')}</span>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
});

export default function OverlayMapBan({ previewState = null }) {
  const [ownMpState, , , , mpHydrated] = useMapPickState();
  const hasPreview = previewState && Array.isArray(previewState.maps);
  const mpState = hasPreview ? previewState : ownMpState;
  const style = { ...DEFAULT_MAP_BAN_STYLE, ...(mpState.style || {}) };
  const team1Tag = tagOf(mpState.team1);
  const team2Tag = tagOf(mpState.team2);
  const teamTag = (key) => (key === 'team2' ? team2Tag : team1Tag);
  const teamLogo = (key) => String((key === 'team2' ? mpState.team2?.logo : mpState.team1?.logo) || '');
  const columns = buildMapPickColumns(mpState, teamTag, teamLogo);
  const sponsors = (style.sponsorLogos || []).filter((s) => s && s.src);
  const sponsorSig = sponsors.map((s) => s.id || s.src).join('|');
  const stateReady = hasPreview ? true : mpHydrated;
  const animationTrigger = mpState.animationTrigger;
  const rootStyle = {
    '--mb-accent': style.accent,
    '--mb-header-bg': style.headerBg,
    '--mb-box-bg': style.boxBg,
    '--mb-dim-rgb': hexToRgb(style.dimColor),
    '--mb-dim-opacity': String(style.dimOpacity),
    '--mb-sponsor-bar-bg': style.sponsorBarBg,
    '--mb-sponsor-bg-image': style.sponsorBarImage ? `url("${style.sponsorBarImage}")` : 'none',
    '--mb-map-name-color': style.mapNameColor,
    '--mb-header-texture': style.headerTexture ? `url("${style.headerTexture}")` : 'none',
    '--mb-header-texture-opacity': String(style.headerTextureOpacity),
    '--mb-empty-bg-image': style.emptyBackgroundImage ? `url("${style.emptyBackgroundImage}")` : 'none',
  };

  return (
    <div className="mb-root" style={rootStyle}>
      {style.backgroundImage ? (
        <img className="mb-bg-image" src={style.backgroundImage} alt="" />
      ) : null}

      <div className="mb-lower-third">
        <BanColumns
          key={`row-${animationTrigger}`}
          columns={columns}
          teamTag={teamTag}
          stateReady={stateReady}
          deciderLogo={style.deciderLogo}
          headerTexture={style.headerTexture}
          headerTextureOpacity={style.headerTextureOpacity}
        />

        <div className="mb-bottom-clip" key={`strip-${animationTrigger}`}>
          <div className="mb-bottom-strip">
            <SponsorBar sponsors={sponsors} />
          </div>
        </div>
      </div>
    </div>
  );
}
