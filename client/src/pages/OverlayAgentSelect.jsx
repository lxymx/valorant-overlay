import { useEffect, useRef, useState } from 'react';
import { useAgentSelectState } from '../hooks/useAgentSelectState';
import { portraitSrc } from '../agentPortraits';

const ROLE_MAP = {
  RAZE: 'Duelist', JETT: 'Duelist', REYNA: 'Duelist', PHOENIX: 'Duelist', YORU: 'Duelist', NEON: 'Duelist', ISO: 'Duelist',
  SOVA: 'Initiator', BREACH: 'Initiator', SKYE: 'Initiator', 'KAY/O': 'Initiator', FADE: 'Initiator', GEKKO: 'Initiator',
  OMEN: 'Controller', BRIMSTONE: 'Controller', VIPER: 'Controller', ASTRA: 'Controller', HARBOR: 'Controller', CLOVE: 'Controller',
  KILLJOY: 'Sentinel', CYPHER: 'Sentinel', SAGE: 'Sentinel', CHAMBER: 'Sentinel', DEADLOCK: 'Sentinel', VYSE: 'Sentinel',
  TEJO: 'Initiator', WAYLAY: 'Duelist', HUSH: 'Duelist',
};

function timerState(remaining) { if (remaining <= 5) return 'urgent'; if (remaining <= 15) return 'warning'; return 'normal'; }

function SponsorRotator({ sponsors, holdSeconds, fadeInMs, fadeOutMs, gapMs, animate }) {
  const count = sponsors.length;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('hold');
  const holdMs = Math.max(1, Number(holdSeconds) || 5) * 1000;
  const fadeIn = Math.max(0, Number(fadeInMs) || 0);
  const fadeOut = Math.max(0, Number(fadeOutMs) || 0);
  const gap = Math.max(0, Number(gapMs) || 0);
  const activeIndex = index < count ? index : 0;

  useEffect(() => {
    if (index >= count && count > 0) {
      setIndex(0);
      setPhase('hold');
    }
  }, [count, index]);

  useEffect(() => {
    if (!animate || count < 2) return undefined;
    let id;
    if (phase === 'hold') id = setTimeout(() => setPhase('out'), holdMs);
    else if (phase === 'out') id = setTimeout(() => setPhase('gap'), fadeOut);
    else if (phase === 'gap') id = setTimeout(() => { setIndex((i) => (i + 1) % count); setPhase('in'); }, gap);
    else id = setTimeout(() => setPhase('hold'), fadeIn);
    return () => clearTimeout(id);
  }, [phase, animate, count, holdMs, fadeOut, gap, fadeIn]);

  const preloadSrc = animate && count > 1 ? sponsors[(activeIndex + 1) % count] : null;

  useEffect(() => {
    if (!preloadSrc) return;
    const img = new Image();
    img.src = preloadSrc;
  }, [preloadSrc]);

  if (count === 0) return null;
  if (count === 1) return <img className="as-sponsor-logo as-sponsor-static" src={sponsors[0]} alt="Sponsor 1" />;
  if (!animate) return <img className="as-sponsor-logo as-sponsor-static" src={sponsors[activeIndex]} alt={`Sponsor ${activeIndex + 1}`} />;

  return (
    <img
      key={`${activeIndex}-${phase}`}
      className={`as-sponsor-logo as-sponsor-${phase}`}
      src={sponsors[activeIndex]}
      alt={`Sponsor ${activeIndex + 1}`}
    />
  );
}

function PlayerSlot({ side, index, player, teamSide, intro, active, flash, playerNameColor, cardTint, showStats }) {
  const [justLocked, setJustLocked] = useState(false);
  const prevLockedRef = useRef(player.locked === true || player.locked === 'true');
  const locked = player.locked === true || player.locked === 'true';
  useEffect(() => {
    const wasLocked = prevLockedRef.current;
    prevLockedRef.current = locked;
    if (!wasLocked && locked) {
      setJustLocked(true);
      const t = setTimeout(() => setJustLocked(false), 1600);
      return () => clearTimeout(t);
    }
  }, [locked]);
  const isLeft = side === 'left';
  const cascadeIndex = isLeft ? 4 - index : index;
  const slotDelay = 640 + cascadeIndex * 100;
  const slot = isLeft ? 5 - index : index + 1;
  const statsW = showStats ? 210 : 0;
  const cardW = showStats ? 123 : 160.91;
  const step = cardW + 6;
  const offset = cascadeIndex === 0 ? statsW + 12 + step : step;
  const role = ROLE_MAP[String(player.agent || '').toUpperCase()] || 'Duelist';
  const portrait = portraitSrc(player.agent);
  const style = { '--slot-delay': `${slotDelay}ms`, 'animationDelay': `${slotDelay}ms`, '--slot': slot, '--cascade-index': cascadeIndex, '--intro-offset': `${offset}px`, zIndex: 15 - cascadeIndex };
  if (cardTint) style.backgroundColor = cardTint;

  return (
    <div
      className={`as-card as-slot ${isLeft ? 'as-slot-left as-wing-left' : 'as-slot-right as-wing-right'} ${intro ? 'as-card-intro' : ''} ${active ? 'as-slot-active' : ''} ${locked ? 'as-slot-locked' : ''} ${flash ? 'as-slot-lockflash' : ''} ${justLocked ? 'as-just-locked' : ''}`}
      data-slot={slot}
      data-side={teamSide}
      data-locked={locked ? 'true' : 'false'}
      style={style}
    >
      {portrait && (
        <img
          className="as-card-portrait"
          data-agent={String(player.agent || '').toUpperCase()}
          src={portrait}
          alt={player.agent}
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
      )}
      <div className="as-card-scrim" />
      {!locked && <div className="as-white-pulse" key={`white-pulse-${side}-${index}`} />}
      <div className={`as-lock-flash ${justLocked ? 'as-lock-flash-play' : ''}`} />
      {player.agent && <img className="as-role-icon" src={`/roles/${role}.webp`} alt={role} />}
      <div className="as-card-text">
        <div className="as-player-name" style={{ color: playerNameColor || '#e8d59b' }}>{player.name}</div>
        <div className="as-agent-name">{player.agent}</div>
      </div>
      {intro && <div className="as-card-curtain" />}
    </div>
  );
}

export default function OverlayAgentSelect() {
  const [state] = useAgentSelectState();
  const dataState = state.dataState === 'closing' ? 'closing' : (state.isVisible ? 'open' : 'hidden');
  const isOpen = dataState === 'open';
  const rootKey = `${dataState}-${state.revealNonce || 0}`;
  const animationsOn = dataState === 'open' && state.animation !== false;
  const hasPlayedIntroRef = useRef(false);
  const prevDataStateRef = useRef(dataState);
  const prevNonceRef = useRef(state.revealNonce || 0);
  const [phase, setPhase] = useState(() => (animationsOn ? 'intro' : 'live'));

  useEffect(() => {
    const prev = prevDataStateRef.current;
    prevDataStateRef.current = dataState;
    const nonce = state.revealNonce || 0;
    const nonceChanged = nonce !== prevNonceRef.current;
    prevNonceRef.current = nonce;

    if (dataState === 'hidden') {
      hasPlayedIntroRef.current = false;
      setPhase('live');
      return;
    }

    const reopened = dataState === 'open' && prev !== 'open';
    if (dataState === 'open' && state.animation !== false && (reopened || nonceChanged)) {
      hasPlayedIntroRef.current = false;
      setPhase('intro');
    }
  }, [dataState, state.revealNonce, state.animation]);

  useEffect(() => {
    if (phase !== 'intro') return undefined;
    const timer = setTimeout(() => {
      hasPlayedIntroRef.current = true;
      setPhase('live');
    }, 4000);
    return () => clearTimeout(timer);
  }, [phase, rootKey]);

  if (dataState === 'hidden') return null;

  const {
    leftTeam, rightTeam, mapName, timer, activeSlot, flashSlots, fontTeam, fontUI,
    bestOf = 5, seriesA, seriesB, playerNameColor, cardTint, showStats = false, sponsors = [],
    sponsorHoldSeconds = 5, sponsorFadeInMs = 150, sponsorFadeOutMs = 800, sponsorGapMs = 150,
    sponsorAnimation = true, showSponsors = true,
  } = state;
  const seriesBestOf = [3, 5, 7].includes(Number(bestOf)) ? Number(bestOf) : 5;
  const maxWins = Math.ceil(seriesBestOf / 2);
  const visibleSponsors = showSponsors !== false ? sponsors : [];
  const sponsorsAnimated = sponsorAnimation !== false && state.animation !== false;
  const progress = timer.total > 0 ? timer.remaining / timer.total : 0;
  const ts = timerState(timer.remaining);

  const renderDiamonds = (count) => {
    const won = Math.max(0, Math.min(Number(count) || 0, maxWins));
    return (
      <div className="as-diamonds">
        {Array.from({ length: maxWins }, (_, i) => (
          <div key={i} className={`as-diamond ${i < won ? 'won' : ''}`} />
        ))}
      </div>
    );
  };

  const renderSlot = (side, i, p) => {
    const isLeft = side === 'left';
    const teamSide = String((isLeft ? leftTeam.side : rightTeam.side) || (isLeft ? 'DEF' : 'ATK')).toUpperCase();
    const active = activeSlot?.side === side && activeSlot?.index === i;
    const flash = (flashSlots[side === 'left' ? 'left' : 'right'] || []).includes(i);
    const agentKey = String(p.agent || 'empty').toLowerCase();
    return (
      <PlayerSlot
        key={`${side}-slot-${i}`}
        side={side}
        index={i}
        player={p}
        teamSide={teamSide}
        intro={phase === 'intro'}
        active={active}
        flash={flash}
        playerNameColor={playerNameColor}
        cardTint={cardTint}
        showStats={showStats}
      />
    );
  };

  const renderStats = (sideKey) => {
    const team = sideKey === 'left' ? leftTeam : rightTeam;
    const st = team.stats || {};
    const sideTag = String(team.side || (sideKey === 'left' ? 'DEF' : 'ATK')).toUpperCase();
    const rows = [
      { label: 'MAP WIN%', value: st.mapWin },
      { label: `${sideTag} WIN%`, value: st.sideWin },
      { label: 'COMP PICK%', value: st.compPick },
    ];
    return (
      <div className={`as-stats-col ${sideKey === 'left' ? 'as-stats-left' : 'as-stats-right'}`} aria-hidden={!showStats}>
        {rows.map((r) => (
          <div className="as-stat" key={r.label}>
            <span className="as-stat-label">{r.label}</span>
            <span className="as-stat-value">{Math.max(0, Math.min(100, Number(r.value) || 0)).toFixed(1)}</span>
          </div>
        ))}
      </div>
    );
  };

  const leftSide = String(leftTeam.side || 'DEF').toUpperCase();
  const rightSide = String(rightTeam.side || 'ATK').toUpperCase();
  const leftSideColor = leftSide === 'ATK' ? '#ff4655' : '#2ee6c5';
  const rightSideColor = rightSide === 'ATK' ? '#ff4655' : '#2ee6c5';

  return (
    <div
      className="as-root"
      data-state={dataState}
      data-stats={showStats ? 'on' : 'off'}
      data-animations={state.animation !== false ? 'on' : 'off'}
      data-intro={phase === 'intro' ? 'playing' : 'done'}
      data-intro-complete={phase === 'live' ? 'true' : 'false'}
      key={rootKey}
      style={{
        '--as-font-team': fontTeam || 'inherit',
        '--as-font-ui': fontUI || 'inherit',
        '--timer-progress': progress,
        '--as-team-a': leftSideColor,
        '--as-team-b': rightSideColor,
        '--as-sponsor-fade-in': `${Math.max(0, Number(sponsorFadeInMs) || 0)}ms`,
        '--as-sponsor-fade-out': `${Math.max(0, Number(sponsorFadeOutMs) || 0)}ms`,
      }}
    >
      <div className="as-header">
        <div className="as-header-left">
          {leftTeam.logo ? <img className="as-team-logo" src={leftTeam.logo} alt="" /> : <img className="as-team-logo as-team-logo-default" src="/default-team-logo.png" alt={leftTeam.shortTag || leftTeam.name} />}
          {renderDiamonds(seriesA)}
        </div>
        <div className="as-header-center">
          <div className="as-header-team-a">
            <span className="as-team-name">{leftTeam.name}</span>
            <span className="as-side-tag">{leftTeam.side}</span>
          </div>
          <div className="as-header-vs">
            <img src="/vs_components.svg" alt="VS" />
          </div>
          <div className="as-header-team-b">
            <span className="as-side-tag">{rightTeam.side}</span>
            <span className="as-team-name">{rightTeam.name}</span>
          </div>
        </div>
        <div className="as-header-right">
          {renderDiamonds(seriesB)}
          {rightTeam.logo ? <img className="as-team-logo" src={rightTeam.logo} alt="" /> : <img className="as-team-logo as-team-logo-default" src="/default-team-logo.png" alt={rightTeam.shortTag || rightTeam.name} />}
        </div>
      </div>

      <div className="as-timer-track" data-timer-state={ts}>
        <div className="as-timer-fill" />
      </div>

      <div className="as-cards-row">
        <div className="as-cards-group as-cards-left">
          {leftTeam.players.map((p, i) => renderSlot('left', i, p))}
        </div>
        {renderStats('left')}
        <div className="as-center-hub">
          <img className="as-center-map-img" src={`/maps/tall/${mapName.charAt(0)}${mapName.slice(1).toLowerCase()}.webp`} alt={mapName} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          <div className="as-center-bottom-fade" />
          <div className="as-center-scrim" />
          <div className="as-map-label">{mapName}</div>
          <div className="as-center-sponsor">
            {visibleSponsors.length > 0 ? (
              <SponsorRotator
                sponsors={visibleSponsors}
                holdSeconds={sponsorHoldSeconds}
                fadeInMs={sponsorFadeInMs}
                fadeOutMs={sponsorFadeOutMs}
                gapMs={sponsorGapMs}
                animate={sponsorsAnimated}
              />
            ) : (
              <img className="as-center-default-logo" src="/default-team-logo.png" alt="" />
            )}
          </div>
        </div>
        {renderStats('right')}
        <div className="as-cards-group as-cards-right">
          {rightTeam.players.map((p, i) => renderSlot('right', i, p))}
        </div>
      </div>
    </div>
  );
}
