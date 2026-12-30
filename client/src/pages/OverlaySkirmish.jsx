import { useEffect, useRef, useState } from 'react';
import { useSkirmishState } from '../hooks/useSkirmishState';
import { agentIconSrc } from '../agentPortraits';

const weaponModules = import.meta.glob('../../public/weapons/*Killfeed.webp', { eager: true, query: '?url', import: 'default' });
function weaponSrc(name) {
  const key = `../../public/weapons/${name}Killfeed.webp`;
    return weaponModules[key] || weaponModules['../../public/weapons/UnknownKillfeed.webp'] || weaponModules['../../public/weapons/Killfeed.webp'];
}
import './skirmish-fonts.css';
import './skirmish.css';

function TeamLogo({ team }) {
  const [failedLogo, setFailedLogo] = useState('');
  const showImage = team.logo && failedLogo !== team.logo;
  if (showImage) {
    return (
      <img
        className="sk-team-logo"
        src={team.logo}
        alt={`${team.tag} logo`}
        draggable="false"
        onError={() => setFailedLogo(team.logo)}
      />
    );
  }
  return (
    <img
      className="sk-vct-fallback"
      src="/assets/vct-logo.png"
      alt="VCT logo"
      draggable="false"
    />
  );
}

function TeamWing({ team, mirrored = false }) {
  const sideClass = team.side === 'ATK' ? 'is-atk' : 'is-def';
  return (
    <div className={`sk-wing ${mirrored ? 'sk-wing-right' : 'sk-wing-left'} ${sideClass}`}>
      <div className="sk-team-logo-wrap">
        <TeamLogo team={team} />
      </div>
      <div className="sk-team-info">
        <span className="sk-team-tag">{team.tag}</span>
        {team.region ? <span className="sk-team-region">{team.region}</span> : null}
      </div>
      <div className="sk-team-score-col">
        <span className="sk-team-score">{team.score}</span>
      </div>
    </div>
  );
}

function cameraSrc(url) {
  const raw = String(url || '').trim();
  if (!raw) return 'about:blank';
  if (!/vdo\.ninja/i.test(raw)) return raw;
  let out = raw;
  if (!/[?&]autostart(=|&|$)/i.test(out)) {
    out += out.includes('?') ? '&autostart' : '?autostart';
  }
  if (!/[?&]cleanoutput(=|&|$)/i.test(out)) {
    out += '&cleanoutput';
  }
  if (!/[?&]muted(=|&|$)/i.test(out)) {
    out += '&muted';
  }
  return out;
}

function SponsorRotator({ sponsors, duration, gap }) {
  const enabled = (Array.isArray(sponsors) ? sponsors : []).filter((s) => s && s.enabled === true && String(s.url || '').trim());
  const urls = enabled.map((s) => s.url);
  const urlsKey = urls.join('|');
  const [src, setSrc] = useState(urls[0] || '');
  const [opacity, setOpacity] = useState(urls.length ? 1 : 0);
  const [failedSrc, setFailedSrc] = useState('');

  useEffect(() => {
    if (urls.length === 0) {
      setSrc('');
      setOpacity(0);
      return undefined;
    }
    setSrc(urls[0]);
    setOpacity(1);
    if (urls.length === 1) return undefined;
    let cancelled = false;
    let index = 0;
    let timer = 0;
    const showSec = Number(duration) > 0 ? Number(duration) : 5;
    const gapSec = Number(gap) >= 0 ? Number(gap) : 1;
    const showMs = showSec * 1000;
    const gapMs = gapSec * 1000;
    const scheduleNext = () => {
      timer = window.setTimeout(() => {
        if (cancelled) return;
        setOpacity(0);
        timer = window.setTimeout(() => {
          if (cancelled) return;
          index = (index + 1) % urls.length;
          setSrc(urls[index]);
          setOpacity(1);
          scheduleNext();
        }, gapMs);
      }, showMs);
    };
    scheduleNext();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [urlsKey, duration, gap]);

  if (!src) return null;
  return (
    <img
      className="sk-sponsor-logo"
      src={src}
      alt="Sponsor"
      draggable="false"
      style={{ opacity, transition: 'opacity 0.5s ease', visibility: failedSrc === src ? 'hidden' : 'visible' }}
      onError={() => setFailedSrc(src)}
    />
  );
}

function PlayerCard({ player, team, mirrored = false }) {
  const hp = Math.max(0, Math.min(100, Number(player.hp) || 0));
  const icon = agentIconSrc(player.agent);
  const weaponName = String(player.weapon || 'VANDAL');
  const weaponPascal = weaponName.charAt(0).toUpperCase() + weaponName.slice(1).toLowerCase();
  const defense = team.side === 'DEF';
  return (
    <div
      className={`sk-pcard ${mirrored ? 'is-right' : 'is-left'} ${defense ? 'is-def' : 'is-atk'}${hp === 0 ? ' is-dead' : ''}`}
    >
      <img className="sk-pcard-base" src="/skirmish/playercard.png" alt="" aria-hidden="true" draggable="false" />
      <div className="sk-pcard-body">
        <div className="sk-pcard-portrait">
          {icon ? (
            <img
              src={icon}
              alt=""
              draggable="false"
              onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
            />
          ) : null}
        </div>
        <div className="sk-pcard-main">
          <div className="sk-pcard-top">
            <span className="sk-pcard-name">{player.name || 'PLAYER'}</span>
            <span className="sk-pcard-hp">{hp}</span>
          </div>
          <div className="sk-pcard-bar">
            <span className="sk-pcard-fill" style={{ width: `${hp}%` }} />
          </div>
          <div className="sk-pcard-weapon">
            <img className="sk-pcard-weapon-img" src={weaponSrc(weaponPascal)} alt="" draggable="false" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OverlaySkirmish({ previewState = null, cleanFeed = false }) {
  const [ownState, , , , hydrated] = useSkirmishState();
  const state = previewState || ownState;
  const ready = previewState ? true : hydrated;
  const leftSide = state.team1.side === 'ATK' ? 'ATK' : 'DEF';
  const rightSide = state.team2.side === 'ATK' ? 'ATK' : 'DEF';
  const totalScore = state.team1.score + state.team2.score;
  const roundNumber = totalScore + 1;
  const leftPlayers = Array.isArray(state.team1.players) ? state.team1.players : [];
  const rightPlayers = Array.isArray(state.team2.players) ? state.team2.players : [];
  const isAlive = (player) => Number(player && player.hp) > 0;
  const aliveLeft = leftPlayers.filter(isAlive);
  const aliveRight = rightPlayers.filter(isAlive);
  const cameraMode = aliveLeft.length === 1 && aliveRight.length === 1;
  const loneDuel = leftPlayers.length === 1 && rightPlayers.length === 1;
  const [countdown, setCountdown] = useState(null);
  const [exiting, setExiting] = useState(false);
  const [clutchLock, setClutchLock] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [roundWinner, setRoundWinner] = useState(null);
  const countdownRef = useRef(null);
  countdownRef.current = countdown;
  const winEndRef = useRef(0);
  const previousRef = useRef(null);

  useEffect(() => {
    if (!ready) return;
    const snapshot = {
      aliveLeft: aliveLeft.map((p) => ({ id: p.id, showCamera: p.showCamera !== false })),
      aliveRight: aliveRight.map((p) => ({ id: p.id, showCamera: p.showCamera !== false })),
    };
    const prev = previousRef.current;
    previousRef.current = snapshot;
    if (countdownRef.current !== null) return;
    if (leftPlayers.length === 0 || rightPlayers.length === 0) return;
    if (aliveLeft.length !== 0 && aliveRight.length !== 0) return;
    const hydrateWin = !prev;
    if (!hydrateWin && (prev.aliveLeft.length === 0 || prev.aliveRight.length === 0)) return;
    const prevLocked = Boolean(prev) && prev.aliveLeft.length === 1 && prev.aliveRight.length === 1
      && prev.aliveLeft[0].showCamera && prev.aliveRight[0].showCamera;
    const leftFinalist = prevLocked ? leftPlayers.find((p) => p.id === prev.aliveLeft[0].id) : null;
    const rightFinalist = prevLocked ? rightPlayers.find((p) => p.id === prev.aliveRight[0].id) : null;
    const lockPair = Boolean(leftFinalist && rightFinalist);
    const leftWins = aliveLeft.length > 0 && aliveRight.length === 0;
    const rightWins = aliveRight.length > 0 && aliveLeft.length === 0;
    const camIds = [...aliveLeft, ...aliveRight]
      .filter((p) => p.showCamera !== false)
      .map((p) => p.id);
    if (lockPair) {
      [leftFinalist, rightFinalist].forEach((p) => {
        if (p.showCamera !== false && !camIds.includes(p.id)) camIds.push(p.id);
      });
    }
    setClutchLock({
      leftId: lockPair ? leftFinalist.id : null,
      rightId: lockPair ? rightFinalist.id : null,
      leftCount: leftPlayers.length,
      rightCount: rightPlayers.length,
      multi: lockPair && (leftPlayers.length > 1 || rightPlayers.length > 1),
      totalScore,
      awardTotal: totalScore,
      camIds,
    });
    setRoundWinner(leftWins ? 'left' : (rightWins ? 'right' : null));
    const durationSec = Number(state.roundWinDuration) > 0 ? Number(state.roundWinDuration) : 6;
    winEndRef.current = Date.now() + durationSec * 1000;
    setCountdown(durationSec);
  }, [ready, state]);

  const countdownActive = countdown !== null;

  useEffect(() => {
    if (!countdownActive) return undefined;
    const timer = window.setInterval(() => {
      const remaining = (winEndRef.current - Date.now()) / 1000;
      if (remaining <= 0) {
        setCountdown(0);
      } else {
        setCountdown(Math.ceil(remaining * 10) / 10);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [countdownActive]);

  useEffect(() => {
    if (!ready) return;
    if (countdown === null || !clutchLock) return;
    if (countdown === 0) {
      if (!exiting) setExiting(true);
      return;
    }
    const rosterChanged = leftPlayers.length !== clutchLock.leftCount || rightPlayers.length !== clutchLock.rightCount;
    const revived = aliveLeft.length > 0 && aliveRight.length > 0;
    const allPlayers = [...leftPlayers, ...rightPlayers];
    const cameraOff = (clutchLock.camIds || []).some((id) => {
      const p = allPlayers.find((pl) => pl.id === id);
      return !p || p.showCamera === false;
    });
    const resetScore = totalScore < clutchLock.awardTotal;
    if (rosterChanged || revived || cameraOff || resetScore) {
      setCountdown(null);
      setClutchLock(null);
      setRoundWinner(null);
    }
  }, [ready, countdown, clutchLock, state, exiting]);

  const finishExit = () => {
    if (clutchLock && clutchLock.multi) setResetting(true);
    setExiting(false);
    setCountdown(null);
    setClutchLock(null);
    setRoundWinner(null);
  };

  useEffect(() => {
    if (!resetting) return undefined;
    const timer = window.setTimeout(() => setResetting(false), 1200);
    return () => window.clearTimeout(timer);
  }, [resetting]);

  const lockLeftPlayer = clutchLock && clutchLock.leftId ? leftPlayers.find((p) => p.id === clutchLock.leftId) || null : null;
  const lockRightPlayer = clutchLock && clutchLock.rightId ? rightPlayers.find((p) => p.id === clutchLock.rightId) || null : null;
  const lockActive = countdown !== null && Boolean(lockLeftPlayer) && Boolean(lockRightPlayer);
  const leftCamPlayer = lockActive ? lockLeftPlayer : (aliveLeft[0] || leftPlayers[0] || null);
  const rightCamPlayer = lockActive ? lockRightPlayer : (aliveRight[0] || rightPlayers[0] || null);
  const staticDuel = loneDuel;
  const winnerTeam = roundWinner === 'left' ? state.team1 : (roundWinner === 'right' ? state.team2 : null);
  const roundWinActive = countdown !== null && Boolean(winnerTeam);
  const roundWinClosing = roundWinActive && countdown === 0 && exiting;
  const roundWinKey = roundWinner ? `${roundWinner}-${clutchLock ? clutchLock.totalScore : 0}` : '';
  const rwWidth = 740;
  const rwHeight = 170;
  const rwBackdropOn = state.roundWinBackdrop !== false;
  const rwBdOpacity = Math.max(0, Math.min(100, Number(state.roundWinBackdropOpacity) || 0));
  const rwBdBlur = Math.max(0, Math.min(24, Number(state.roundWinBackdropBlur) || 0));
  const rwBackdropImage = typeof state.roundWinBackdropImage === 'string' ? state.roundWinBackdropImage.trim() : '';
  const rwBannerLogo = typeof state.roundWinLogo === 'string' ? state.roundWinLogo.trim() : '';
  const rwStyle = {
    '--rw-w': `${rwWidth}px`,
    '--rw-h': `${rwHeight}px`,
    '--rw-bd-opacity': String(rwBdOpacity / 100),
    '--rw-bd-blur': `${rwBdBlur}px`,
    '--rw-logo': '72px',
    '--rw-font': '60px',
    '--rw-tag-logo': '28px',
    '--rw-tag-font': '24px',
  };
  const leftHasCam = cameraMode && Boolean(String((aliveLeft[0] || {}).cameraUrl || '').trim()) && Boolean(aliveLeft[0] && aliveLeft[0].showCamera);
  const rightHasCam = cameraMode && Boolean(String((aliveRight[0] || {}).cameraUrl || '').trim()) && Boolean(aliveRight[0] && aliveRight[0].showCamera);
  const showBoth1v1Cams = cameraMode && leftHasCam && rightHasCam;
  const leftCamOpen = showBoth1v1Cams;
  const rightCamOpen = showBoth1v1Cams;
  const leftHighlight = leftCamOpen && (cameraMode || lockActive);
  const rightHighlight = rightCamOpen && (cameraMode || lockActive);
  const leftFeaturedId = leftHighlight
    ? ((lockActive && lockLeftPlayer) ? lockLeftPlayer.id : (aliveLeft[0] ? aliveLeft[0].id : null))
    : null;
  const rightFeaturedId = rightHighlight
    ? ((lockActive && lockRightPlayer) ? lockRightPlayer.id : (aliveRight[0] ? aliveRight[0].id : null))
    : null;
  const leftCamUrl = leftCamPlayer ? cameraSrc(leftCamPlayer.cameraUrl) : 'about:blank';
  const rightCamUrl = rightCamPlayer ? cameraSrc(rightCamPlayer.cameraUrl) : 'about:blank';

  if (!ready) return null;

  const topScoreBackdrop = (
    <>
      <img className="sk-layer sk-layer-overlay3" src="/skirmish/overlay3.svg" alt="" aria-hidden="true" draggable="false" />
      <img className="sk-layer sk-layer-left-gradient" src="/skirmish/leftGradient.svg" alt="" aria-hidden="true" draggable="false" />
      <img className="sk-layer sk-layer-right-gradient" src="/skirmish/rightGradient.svg" alt="" aria-hidden="true" draggable="false" />
      <img className="sk-layer sk-layer-left1" src={`/skirmish/left1${leftSide}.svg`} alt="" aria-hidden="true" draggable="false" />
      <img className="sk-layer sk-layer-right1" src={`/skirmish/right1${rightSide}.svg`} alt="" aria-hidden="true" draggable="false" />
      <img className="sk-layer sk-layer-left2" src={`/skirmish/left2${leftSide}.svg`} alt="" aria-hidden="true" draggable="false" />
      <img className="sk-layer sk-layer-right2" src={`/skirmish/right2${rightSide}.svg`} alt="" aria-hidden="true" draggable="false" />
      <img className="sk-layer sk-layer-overlay1" src="/skirmish/overlay1.svg" alt="" aria-hidden="true" draggable="false" />
      <img className="sk-layer sk-layer-overlay2" src="/skirmish/overlay2.svg" alt="" aria-hidden="true" draggable="false" />
      <img className="sk-layer sk-layer-overlay6" src="/skirmish/overlay6.svg" alt="" aria-hidden="true" draggable="false" />
      <img className="sk-layer sk-layer-overlay4" src="/skirmish/overlay4.svg" alt="" aria-hidden="true" draggable="false" />
      <img className="sk-layer sk-layer-overlay5" src="/skirmish/overlay5.svg" alt="" aria-hidden="true" draggable="false" />
    </>
  );

  return (
    <div className={`sk-root${resetting ? ' is-round-reset' : ''}${staticDuel ? ' is-static-duel' : ''}`}>
      <div className="sk-stage">
        <div className="sk-top-score">
          {[0, 1].map((index) => (
            <div className="top-score-overlay-layer" key={`top-score-layer-${index}`} aria-hidden="true">
              {topScoreBackdrop}
            </div>
          ))}
        </div>

        {roundWinActive ? (
          <div
            className={`sk-round-win is-${roundWinner}${roundWinClosing ? ' is-closing' : ''}${rwBackdropOn ? '' : ' is-no-backdrop'}`}
            key={`win-${roundWinKey}`}
            style={rwStyle}
            role="status"
            aria-label="Round win"
          >
            <div className="sk-rw-design">
              <div className="sk-rw-backdrop" />
              <div className="sk-rw-panel" />
              {rwBackdropImage ? (
                <div className="sk-rw-image" style={{ backgroundImage: `url("${rwBackdropImage}")` }} />
              ) : null}
              <div className="sk-rw-doors" aria-hidden="true">
                <div
                  className="sk-rw-door sk-rw-door-left"
                  onAnimationEnd={(e) => {
                    if (roundWinClosing && e.animationName === 'sk-rw-door-close-left') finishExit();
                  }}
                />
                <div className="sk-rw-door sk-rw-door-right" />
              </div>
              <div className="sk-rw-clip">
                <div className="sk-rw-notch">
                  {rwBannerLogo ? (
                    <img className="sk-rw-banner-logo" src={rwBannerLogo} alt="Banner logo" draggable="false" />
                  ) : (
                    <img className="sk-rw-vct" src="/assets/vct-logo.png" alt="VCT" draggable="false" />
                  )}
                </div>
                <div className="sk-rw-headline">ROUND WIN</div>
                <div className="sk-rw-strip">
                  <span className="sk-rw-logo">
                    <TeamLogo team={winnerTeam} />
                  </span>
                  <span className="sk-rw-tag">{winnerTeam.tag}</span>
                </div>
                <div className="sk-rw-cover sk-rw-cover-logo" aria-hidden="true" />
                <div className="sk-rw-cover sk-rw-cover-headline" aria-hidden="true" />
                <div className="sk-rw-cover sk-rw-cover-strip" aria-hidden="true" />
              </div>
            </div>
          </div>
        ) : null}

        <div className="sk-center-fill">
          <img
            className={`sk-vct-center${countdown !== null ? ' is-hidden' : ''}`}
            src="/assets/vct-logo.png"
            alt="VCT"
            draggable="false"
          />
          <div className={`sk-countdown${countdown !== null ? '' : ' is-hidden'}`}>
            {`0:${String(countdown === null ? Math.ceil(Number(state.roundWinDuration) || 6) : Math.ceil(countdown)).padStart(2, '0')}`}
          </div>
        </div>

        <div className="sk-stage-text">{state.stage}</div>
        <div className="sk-round-label">{`ROUND ${roundNumber}`}</div>

        <TeamWing team={state.team1} />
        <TeamWing team={state.team2} mirrored />

        {state.showSponsors !== false ? (
          cleanFeed ? (
            <div className="sk-sponsor-area is-clean-feed" aria-hidden="true" />
          ) : (
            <div className="sk-sponsor-area">
              <div className="sk-sponsor-bg" aria-hidden="true" />
              <SponsorRotator sponsors={state.sponsors} duration={state.sponsorDuration} gap={state.sponsorGap} />
            </div>
          )
        ) : null}
      </div>

      <div className="sk-players sk-players-left">
        {leftPlayers.map((player, index) => {
          const featured = leftHighlight && player.id === leftFeaturedId;
          const collapsed = leftHighlight && player.id !== leftFeaturedId;
          const style = featured && !staticDuel ? { transform: `translateY(-${index * 100}px)` } : undefined;
          return (
            <div
              className={`sk-player-slot${collapsed ? ' is-collapsed' : ''}${featured ? ' is-featured' : ''}`}
              key={player.id}
              style={style}
            >
              <PlayerCard player={player} team={state.team1} />
            </div>
          );
        })}
      </div>
      <div className="sk-players sk-players-right">
        {rightPlayers.map((player, index) => {
          const featured = rightHighlight && player.id === rightFeaturedId;
          const collapsed = rightHighlight && player.id !== rightFeaturedId;
          const style = featured && !staticDuel ? { transform: `translateY(-${index * 100}px)` } : undefined;
          return (
            <div
              className={`sk-player-slot${collapsed ? ' is-collapsed' : ''}${featured ? ' is-featured' : ''}`}
              key={player.id}
              style={style}
            >
              <PlayerCard player={player} team={state.team2} mirrored />
            </div>
          );
        })}
      </div>
      <div className={`sk-camera-box sk-camera-left${leftCamOpen ? ' is-open' : ''}`}>
        <iframe
          key={leftCamUrl}
          className="sk-camera-iframe"
          src={leftCamUrl}
          title="Player camera left"
          allow="autoplay; camera; microphone; fullscreen; display-capture; picture-in-picture"
          referrerPolicy="no-referrer-when-downgrade"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, display: 'block', zIndex: 10 }}
        />
      </div>
      <div className={`sk-camera-box sk-camera-right${rightCamOpen ? ' is-open' : ''}`}>
        <iframe
          key={rightCamUrl}
          className="sk-camera-iframe"
          src={rightCamUrl}
          title="Player camera right"
          allow="autoplay; camera; microphone; fullscreen; display-capture; picture-in-picture"
          referrerPolicy="no-referrer-when-downgrade"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, display: 'block', zIndex: 10 }}
        />
      </div>
    </div>
  );
}
