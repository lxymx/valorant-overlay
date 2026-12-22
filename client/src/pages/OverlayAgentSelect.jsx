import { useEffect, useRef, useState } from 'react';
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

function WipeLayer({ isIntro }) {
  const modeRef = useRef(isIntro);
  return <div className={`as-card-wipe as-color-wipe ${modeRef.current ? 'as-wipe-intro' : 'as-wipe-swap'}`} />;
}

function SponsorRotator({ sponsors, holdSeconds, animate }) {
  const count = sponsors.length;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('in');
  const holdMs = Math.max(1, Number(holdSeconds) || 5) * 1000;
  const activeIndex = index < count ? index : 0;

  useEffect(() => {
    if (index >= count && count > 0) {
      setIndex(0);
      setPhase('in');
    }
  }, [count, index]);

  useEffect(() => {
    if (!animate || count < 2) return undefined;
    if (phase === 'in') {
      const id = setTimeout(() => setPhase('hold'), 600);
      return () => clearTimeout(id);
    }
    if (phase === 'hold') {
      const id = setTimeout(() => setPhase('out'), holdMs);
      return () => clearTimeout(id);
    }
    if (phase === 'out') {
      const id = setTimeout(() => setPhase('gap'), 800);
      return () => clearTimeout(id);
    }
    if (phase === 'gap') {
      const id = setTimeout(() => {
        setIndex((i) => (i + 1) % count);
        setPhase('in');
      }, 150);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [phase, animate, count, holdMs]);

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
      key={activeIndex}
      className={`as-sponsor-logo as-sponsor-${phase}`}
      src={sponsors[activeIndex]}
      alt={`Sponsor ${activeIndex + 1}`}
    />
  );
}

export default function OverlayAgentSelect() {
  const [state] = useAgentSelectState();
  const dataState = state.dataState === 'closing' ? 'closing' : (state.isVisible ? 'open' : 'hidden');
  const isOpen = dataState === 'open';
  const [introPhase, setIntroPhase] = useState(isOpen);
  const [portraitIntro, setPortraitIntro] = useState(isOpen);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    setIntroPhase(isOpen);
    setPortraitIntro(isOpen);
  }

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(() => setIntroPhase(false), 1450);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(() => setPortraitIntro(false), 2050);
    return () => clearTimeout(timer);
  }, [isOpen]);

  if (dataState === 'hidden') return null;

  const { leftTeam, rightTeam, mapName, timer, activeSlot, flashSlots, fontTeam, fontUI, bestOf = 5, seriesA, seriesB, playerNameColor, sponsors = [], sponsorHoldSeconds = 5, sponsorAnimation = true, showSponsors = true } = state;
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
    const role = ROLE_MAP[String(p.agent || '').toUpperCase()] || 'Duelist';
    const portrait = portraitSrc(p.agent);
    const locked = p.locked === true || p.locked === 'true';
    const active = activeSlot?.side === side && activeSlot?.index === i;
    const flash = (flashSlots[side === 'left' ? 'left' : 'right'] || []).includes(i);
    const isLeft = side === 'left';
    const teamSide = String((isLeft ? leftTeam.side : rightTeam.side) || (isLeft ? 'DEF' : 'ATK')).toUpperCase();
    const agentKey = String(p.agent || 'empty').toLowerCase();
    return (
      <div key={`${side}-${i}`} className={`as-card as-slot ${isLeft ? 'as-slot-left as-wing-left' : 'as-slot-right as-wing-right'} ${active ? 'as-slot-active' : ''} ${locked ? 'as-slot-locked' : ''} ${flash ? 'as-slot-lockflash' : ''}`} data-slot={isLeft ? 5 - i : i + 1} data-side={teamSide} data-locked={locked ? 'true' : 'false'}>
        {portrait && <img key={`${side}-${i}-${agentKey}-portrait`} className="as-card-portrait" src={portrait} alt={p.agent} onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
        <div className="as-card-scrim" />
        <WipeLayer key={`${side}-${i}-${agentKey}-wipe`} isIntro={introPhase} />
        <div key={`${side}-${i}-${locked ? 'locked' : 'unlocked'}-lockflash`} className="as-lock-flash" />
        {p.agent && <img className="as-role-icon" src={`/roles/${role}.webp`} alt={role} />}
        <div className="as-card-text">
          <div className="as-player-name" style={{ color: playerNameColor || '#e8d59b' }}>{p.name}</div>
          <div className="as-agent-name">{p.agent}</div>
        </div>
        <div className="as-card-curtain" />
      </div>
    );
  };

  const leftSide = String(leftTeam.side || 'DEF').toUpperCase();
  const rightSide = String(rightTeam.side || 'ATK').toUpperCase();
  const leftSideColor = leftSide === 'ATK' ? '#ff4655' : '#2ee6c5';
  const rightSideColor = rightSide === 'ATK' ? '#ff4655' : '#2ee6c5';

  return (
    <div className="as-root" data-state={dataState} data-intro={portraitIntro ? 'true' : 'false'} data-animations={state.animation !== false ? 'on' : 'off'} key={`${dataState}-${state.revealNonce || 0}`} style={{ '--as-font-team': fontTeam || 'inherit', '--as-font-ui': fontUI || 'inherit', '--timer-progress': progress, '--as-team-a': leftSideColor, '--as-team-b': rightSideColor }}>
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
              <SponsorRotator sponsors={visibleSponsors} holdSeconds={sponsorHoldSeconds} animate={sponsorsAnimated} />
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
