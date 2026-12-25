import { BreakdownHeader, AccentBar, MapCard, BrandingBox, RoundReasonIcon, TeamLogo } from '../components/BreakdownCommon';
import { useBreakdownState } from '../hooks/useBreakdownState';
import '../breakdown.css';

function teamStatsFallback(team) {
  return {
    tag: 'TEAM',
    status: 'WIN',
    score: 0,
    logo: '',
    ...(team || {}),
  };
}

export default function OverlayMapBreakdown({ previewState = null }) {
  const [ownState] = useBreakdownState();
  const state = previewState || ownState;
  const leftTeam = teamStatsFallback(state.leftTeam);
  const rightTeam = teamStatsFallback(state.rightTeam);
  const stats = state.mapStats || {};
  const ls = stats.left || {};
  const rs = stats.right || {};
  const rounds = Array.isArray(state.rounds) ? state.rounds : [];

  const rows = [
    { key: 'first-kills', label: 'FIRST KILLS', icon: '/icons/first-kill.png', left: ls.firstKills || '0', right: rs.firstKills || '0' },
    { key: 'thrifties', label: 'THRIFTIES', icon: '/icons/thrifties.png', left: ls.thrifties || '0', right: rs.thrifties || '0' },
    {
      key: 'post-plants',
      label: 'POST PLANTS',
      icon: '/icons/spike-planted.png',
      left: `${ls.postPlants || '0'}/${ls.postPlantsTotal || '0'}`,
      right: `${rs.postPlants || '0'}/${rs.postPlantsTotal || '0'}`,
    },
    { key: 'clutches', label: 'CLUTCHES', icon: '/icons/headshot.png', left: ls.clutches || '0', right: rs.clutches || '0' },
  ];

  let winnerSide = 'left';
  if (leftTeam.status === 'WIN' && rightTeam.status !== 'WIN') winnerSide = 'left';
  else if (rightTeam.status === 'WIN' && leftTeam.status !== 'WIN') winnerSide = 'right';
  else if ((Number(rightTeam.score) || 0) > (Number(leftTeam.score) || 0)) winnerSide = 'right';
  const winnerTeam = winnerSide === 'left' ? leftTeam : rightTeam;

  return (
    <div
      className="bd-root bd-map-root"
      data-bg={state.showBackground !== false ? 'on' : 'off'}
      data-texture={state.accentTexture ? 'custom' : 'default'}
      style={{
        '--bd-accent': state.accent,
        '--bd-accent-2': state.accent2,
        '--accent-color': state.accent,
        '--accent-texture': state.accentTexture ? `url("${state.accentTexture}")` : 'none',
        '--stat-icon-color': state.statIconColor || '#fffbd3',
        '--timeline-line-color': state.timelineLineColor || '#ffffff',
      }}
    >
      {state.showBackground !== false && <div className="bd-backdrop" aria-hidden="true" />}

      <div className="bd-map-wrapper">
        <BreakdownHeader leftTeam={leftTeam} rightTeam={rightTeam} centerLogo={state.centerLogo} />

        <AccentBar />

        <div className="bd-map-body">
          <MapCard mapName={state.mapName} mapImage={state.mapImage} />

          <main className="bd-map-center">
            <section className="bd-map-stats">
              {rows.map(({ key, label, icon, left, right }) => (
                <div className="bd-map-stat-row" key={label}>
                  <div className="bd-map-stat-value bd-map-stat-left">{left}</div>
                  <div className="bd-map-stat-mid">
                    <span className={`bd-map-stat-icon bd-map-stat-icon-${key}`} style={{ '--stat-icon-src': `url("${icon}")` }} aria-hidden="true" />
                    <div className="bd-map-stat-label">{label}</div>
                  </div>
                  <div className="bd-map-stat-value bd-map-stat-right">{right}</div>
                </div>
              ))}
            </section>

            <AccentBar className="bd-map-inner-bar" />

            <section className="bd-map-timeline">
              {rounds.length === 0 ? (
                <div className="bd-map-timeline-empty">NO ROUNDS YET</div>
              ) : (
                <div className="bd-map-timeline-track">
                  <div className="bd-map-rounds bd-map-rounds-nums" data-count={rounds.length + 1}>
                    {rounds.map((r, i) => (
                      <div key={i} className="bd-map-round">
                        <div className="bd-map-round-num">{i + 1}</div>
                      </div>
                    ))}
                    <div className="bd-map-round bd-map-win-col">
                      <div className="bd-map-round-num bd-map-win-num">WIN</div>
                    </div>
                  </div>
                  <div className="bd-map-timeline-line" aria-hidden="true" />
                  <div className="bd-map-rounds bd-map-rounds-icons" data-count={rounds.length + 1}>
                    {rounds.map((r, i) => (
                      <div
                        key={i}
                        className={`bd-map-round ${r.winner === winnerSide ? 'bd-map-round-tint-white' : 'bd-map-round-tint-accent'}`}
                      >
                        <RoundReasonIcon condition={r.condition} className="bd-map-round-icon" />
                      </div>
                    ))}
                    <div className="bd-map-round bd-map-win-col">
                      <div className="bd-map-win-logo">
                        <TeamLogo logo={winnerTeam.logo} tag={winnerTeam.tag} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </main>

          <BrandingBox logo={state.brandingLogo} />
        </div>
      </div>
    </div>
  );
}
