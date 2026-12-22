import { useEffect, useState } from 'react';
import { useAgentSelectState } from '../hooks/useAgentSelectState';
import { portraitSrc } from '../agentPortraits';

const ROLE_MAP = {
  RAZE: 'Duelist', JETT: 'Duelist', REYNA: 'Duelist', PHOENIX: 'Duelist', YORU: 'Duelist', NEON: 'Duelist', ISO: 'Duelist',
  SOVA: 'Initiator', BREACH: 'Initiator', SKYE: 'Initiator', 'KAY/O': 'Initiator', FADE: 'Initiator', GEKKO: 'Initiator',
  OMEN: 'Controller', BRIMSTONE: 'Controller', VIPER: 'Controller', ASTRA: 'Controller', HARBOR: 'Controller', CLOVE: 'Controller',
  KILLJOY: 'Sentinel', CYPHER: 'Sentinel', SAGE: 'Sentinel', CHAMBER: 'Sentinel', DEADLOCK: 'Sentinel', VYSE: 'Sentinel',
  TEJO: 'Initiator', WAYLAY: 'Duelist',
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

function PlayerSlot({ side, index, player, teamSide, intro, active, flash, playerNameColor, cardTint }) {
  const [introMount] = useState(intro);
  const isLeft = side === 'left';
  const slot = isLeft ? 5 - index : index + 1;
  const slotDelay = (slot - 1) * 60;
  const locked = player.locked === true || player.locked === 'true';
  const role = ROLE_MAP[String(player.agent || '').toUpperCase()] || 'Duelist';
  const portrait = portraitSrc(player.agent);
  const darkBase = teamSide === 'ATK' ? '#020101' : '#0a0f14';
  const style = { '--slot-delay': `${slotDelay}ms` };
  if (cardTint) style.background = `linear-gradient(to bottom, ${cardTint} 0%, ${darkBase} 100%)`;

  return (
    <div
      className={`as-card as-slot ${isLeft ? 'as-slot-left as-wing-left' : 'as-slot-right as-wing-right'} ${introMount ? 'as-card-intro' : ''} ${active ? 'as-slot-active' : ''} ${locked ? 'as-slot-locked' : ''} ${flash ? 'as-slot-lockflash' : ''}`}
      data-slot={slot}
      data-side={teamSide}
      data-locked={locked ? 'true' : 'false'}
      style={style}
    >
      {portrait && (
        <img
          className="as-card-portrait"
          src={portrait}
          alt={player.agent}
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
      )}
      <div className="as-card-scrim" />
      {!introMount && <div className="as-card-wipe as-color-wipe as-wipe-swap" />}
      <div className="as-lock-flash" />
      {player.agent && <img className="as-role-icon" src={`/roles/${role}.webp`} alt={role} />}
      <div className="as-card-text">
        <div className="as-player-name" style={{ color: playerNameColor || '#e8d59b' }}>{player.name}</div>
        <div className="as-agent-name">{player.agent}</div>
      </div>
      <div className="as-card-curtain" />
    </div>
  );
}

export default function OverlayAgentSelect() {
  const [state] = useAgentSelectState();
  const dataState = state.dataState === 'closing' ? 'closing' : (state.isVisible ? 'open' : 'hidden');
  const isOpen = dataState === 'open';
  const rootKey = `${dataState}-${state.revealNonce || 0}`;
  const [introPhase, setIntroPhase] = useState(isOpen);
  const [prevKey, setPrevKey] = useState(rootKey);

  if (rootKey !== prevKey) {
    setPrevKey(rootKey);
    setIntroPhase(dataState === 'open');
  }

  useEffect(() => {
    if (dataState !== 'open') return undefined;
    const timer = setTimeout(() => setIntroPhase(false), 1450);
    return () => clearTimeout(timer);
  }, [rootKey, dataState]);

  if (dataState === 'hidden') return null;

  const {
    leftTeam, rightTeam, mapName, timer, activeSlot, flashSlots, fontTeam, fontUI,
    bestOf = 5, seriesA, seriesB, playerNameColor, cardTint, sponsors = [],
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
        key={`${side}-${i}-${agentKey}`}
        side={side}
        index={i}
        player={p}
        teamSide={teamSide}
        intro={introPhase}
        active={active}
        flash={flash}
        playerNameColor={playerNameColor}
        cardTint={cardTint}
      />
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
      data-animations={state.animation !== false ? 'on' : 'off'}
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
        {leftTeam.players.map((p, i) => renderSlot('left', i, p))}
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
        {rightTeam.players.map((p, i) => renderSlot('right', i, p))}
      </div>
    </div>
  );
}
