import { mapArtPath } from '../data/breakdownDefault';

export function TeamLogo({ logo, tag, className = '' }) {
  const src = logo || '/default-team-logo.png';
  return (
    <img
      className={className}
      src={src}
      alt={tag || 'Team logo'}
      onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
    />
  );
}

export function AccentBar({ className = '' }) {
  return <div className={`bd-accent-bar ${className}`.trim()} aria-hidden="true" />;
}

function HeaderSide({ team, side }) {
  const status = String(team.status || (side === 'left' ? 'WIN' : 'LOSS')).toUpperCase() === 'LOSS' ? 'LOSS' : 'WIN';
  const tag = String(team.tag || '').toUpperCase().slice(0, 4);
  const score = Math.max(0, Number(team.score) || 0);
  const logo = (
    <div className="bd-team-crest">
      <TeamLogo logo={team.logo} tag={tag} />
    </div>
  );
  const info = (
    <div className="bd-team-headinfo">
      <div className="bd-team-headtag">{tag || '—'}</div>
      <div className="bd-team-headresult">{status}</div>
    </div>
  );
  const scoreEl = (
    <div className="bd-team-headscore">{score}</div>
  );
  if (side === 'left') {
    return (
      <div className="bd-team-head bd-team-head-left">
        {logo}
        {info}
        {scoreEl}
      </div>
    );
  }
  return (
    <div className="bd-team-head bd-team-head-right">
      {scoreEl}
      {info}
      {logo}
    </div>
  );
}

export function BreakdownHeader({ leftTeam, rightTeam, centerLogo }) {
  const defaultCenter = !centerLogo;
  const centerSrc = centerLogo || '/default-team-logo.png';
  return (
    <div className="bd-team-headerrow">
      <HeaderSide team={leftTeam} side="left" />
      <div className="bd-team-center-brand">
        <img
          className={`bd-team-center-logo ${defaultCenter ? 'bd-default-logo-white' : ''}`}
          src={centerSrc}
          alt="Broadcast logo"
          onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
        />
      </div>
      <HeaderSide team={rightTeam} side="right" />
    </div>
  );
}

export function MapCard({ mapName, mapImage }) {
  const name = String(mapName || 'MAP').toUpperCase();
  const src = mapImage || mapArtPath(name);
  return (
    <aside className="bd-map-card">
      <div className="bd-map-card-art">
        <img
          src={src}
          alt={name}
          onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
        />
      </div>
      <div className="bd-map-card-name">{name}</div>
    </aside>
  );
}

export function BrandingBox({ logo }) {
  const isDefault = !logo;
  const src = logo || '/default-team-logo.png';
  return (
    <aside className="bd-brand-box">
      <img
        className={isDefault ? 'bd-default-logo-white' : ''}
        src={src}
        alt="Broadcast logo"
        onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
      />
    </aside>
  );
}

const SVG_PROPS = {
  viewBox: '0 0 48 48',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
};

export function FirstKillsIcon({ className = '' }) {
  return (
    <svg className={className} {...SVG_PROPS}>
      <path d="M24 5c-9.4 0-17 7-17 16 0 5.5 2.8 9.8 6.5 12.3V39a3 3 0 0 0 3 3h15a3 3 0 0 0 3-3v-5.7C38.2 30.8 41 26.5 41 21c0-9-7.6-16-17-16Z" />
      <circle cx="17" cy="22" r="3.4" fill="currentColor" stroke="none" />
      <circle cx="31" cy="22" r="3.4" fill="currentColor" stroke="none" />
      <path d="M24 27v5M19 36v6M29 36v6" />
    </svg>
  );
}

export function ThriftiesIcon({ className = '' }) {
  return (
    <svg className={className} {...SVG_PROPS}>
      <circle cx="24" cy="24" r="18" />
      <circle cx="24" cy="24" r="11" />
      <path d="M24 13v22M18 18h12M18 30h12" />
    </svg>
  );
}

export function PostPlantsIcon({ className = '' }) {
  return (
    <svg className={className} {...SVG_PROPS}>
      <path d="M24 5 42 40H6L24 5Z" />
      <circle cx="24" cy="28" r="5" />
      <path d="M24 16v6" />
    </svg>
  );
}

export function ClutchesIcon({ className = '' }) {
  return (
    <svg className={className} {...SVG_PROPS}>
      <circle cx="24" cy="24" r="11" />
      <path d="M24 3v11M24 34v11M3 24h11M34 24h11M9 9l7 7M39 9l-7 7M9 39l7-7M39 39l-7-7" />
      <circle cx="24" cy="24" r="2.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function RoundConditionIcon({ condition, className = '' }) {
  const c = String(condition || 'elimination').toLowerCase();
  if (c === 'detonation') {
    return (
      <svg className={className} {...SVG_PROPS}>
        <path d="M24 22 34 41H14L24 22Z" fill="currentColor" stroke="none" />
        <path d="M24 4v9M8 10l6 6M40 10l-6 6M4 27h8M44 27h-8" />
      </svg>
    );
  }
  if (c === 'defuse') {
    return (
      <svg className={className} {...SVG_PROPS}>
        <path d="M14 5l12 22M34 5 22 27" />
        <circle cx="15" cy="36" r="5" />
        <circle cx="33" cy="36" r="5" />
        <path d="M15 31l11-15M33 31 22 16" />
      </svg>
    );
  }
  if (c === 'time') {
    return (
      <svg className={className} {...SVG_PROPS}>
        <circle cx="24" cy="24" r="18" />
        <path d="M24 13v11l8 5" />
      </svg>
    );
  }
  return (
    <svg className={className} {...SVG_PROPS} strokeWidth={4.5}>
      <path d="M10 10l28 28M38 10 10 38" />
    </svg>
  );
}

const ROUND_REASON_SRC = {
  elimination: '/icons/round-elimination.webp',
  detonation: '/icons/round-detonation.webp',
  defuse: '/icons/round-defuse.webp',
  time: '/icons/round-time.webp',
};

export function RoundReasonIcon({ condition, className = '' }) {
  const c = String(condition || 'elimination').toLowerCase();
  const src = ROUND_REASON_SRC[c] || ROUND_REASON_SRC.elimination;
  return (
    <span
      className={`bd-round-reason ${className}`.trim()}
      style={{ '--reason-src': `url("${src}")` }}
      aria-hidden="true"
    />
  );
}
