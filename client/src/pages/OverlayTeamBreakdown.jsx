import { Fragment } from 'react';
import { useBreakdownState } from '../hooks/useBreakdownState';
import { useAgentSelectState } from '../hooks/useAgentSelectState';
import { syncedAgent } from '../agentSelectSync';
import { portraitSrc, agentIconSrc } from '../agentPortraits';
import { BreakdownHeader, AccentBar, MapCard, BrandingBox } from '../components/BreakdownCommon';
import '../breakdown.css';

function emptyPlayer() {
  return { name: '', agent: '', kda: '', acs: '', firstKills: '' };
}

function getSides(team, fallback, side, agentState) {
  const rawPlayers = Array.isArray(team?.players) ? team.players : [];
  const players = rawPlayers.map((p, i) => ({
    ...emptyPlayer(),
    ...(p || {}),
    agent: syncedAgent(agentState, side, i),
  }));
  const mvpIndex = Math.max(0, Math.min(4, Number(team?.mvpIndex) || 0));
  const mvp = { ...emptyPlayer(), ...(players[mvpIndex] || {}) };
  const rest = players
    .map((p, i) => ({ ...emptyPlayer(), ...(p || {}), _index: i }))
    .filter((p) => p._index !== mvpIndex)
    .slice(0, 4);
  while (rest.length < 4) rest.push({ ...emptyPlayer(), _index: -1 - rest.length });
  return { mvp, rest, team: { ...fallback, ...(team || {}) } };
}

function MvpCard({ side, mvp }) {
  const agentUpper = String(mvp.agent || 'AGENT').toUpperCase();
  const portrait = portraitSrc(mvp.agent);
  const playerName = String(mvp.name || 'PLAYER').toUpperCase();
  return (
    <div className={`bd-team-mvp bd-team-mvp-${side}`}>
      <div className="bd-team-mvp-badge">MVP</div>
      <div className={`bd-team-mvp-portrait bd-team-mvp-portrait-${side}`}>
        {portrait ? (
          <img src={portrait} alt={agentUpper} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
        ) : (
          <div className="bd-team-mvp-art-empty" />
        )}
      </div>
      <div className={`bd-team-mvp-names bd-team-mvp-names-${side}`}>
        <div className="bd-team-mvp-agent">{agentUpper}</div>
        <div className="bd-team-mvp-player">{playerName}</div>
      </div>
      <div className={`bd-team-mvp-stats bd-team-mvp-stats-${side}`}>
        <div className="bd-team-mvp-value">{mvp.kda || '—'}</div>
        <div className="bd-team-mvp-value">{mvp.acs || '—'}</div>
        <div className="bd-team-mvp-value">{mvp.firstKills || '—'}</div>
      </div>
    </div>
  );
}

function PlayerRow({ side, player }) {
  const icon = agentIconSrc(player.agent);
  const agent = String(player.agent || '—').toUpperCase();
  const name = String(player.name || '—').toUpperCase();
  const left = side === 'left';
  const portrait = (
    <div className="bd-team-row-portrait">
      {icon ? <img src={icon} alt={agent} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} /> : null}
    </div>
  );
  const idBlock = (
    <div className="bd-team-row-id">
      <div className="bd-team-row-agent">{agent}</div>
      <div className="bd-team-row-player">{name}</div>
    </div>
  );
  const statsBlock = (
    <div className="bd-team-row-stats">
      <div className="bd-team-row-kda">{player.kda || '—'}</div>
      <div className="bd-team-row-acs">{player.acs || '—'}</div>
    </div>
  );
  return (
    <div className={`bd-team-row-side bd-team-row-side-${side}`}>
      {left ? (
        <>
          {portrait}
          {idBlock}
          {statsBlock}
        </>
      ) : (
        <>
          {statsBlock}
          {idBlock}
          {portrait}
        </>
      )}
    </div>
  );
}

export default function OverlayTeamBreakdown({ previewState = null }) {
  const [ownState] = useBreakdownState();
  const [agentState] = useAgentSelectState();
  const state = previewState || ownState;
  const left = getSides(state.leftTeam, { tag: 'TEAM A', status: 'WIN', score: 0, logo: '' }, 'left', agentState);
  const right = getSides(state.rightTeam, { tag: 'TEAM B', status: 'LOSS', score: 0, logo: '' }, 'right', agentState);

  return (
    <div
      className="bd-root bd-team-root"
      data-bg={state.showBackground !== false ? 'on' : 'off'}
      data-texture={state.accentTexture ? 'custom' : 'default'}
      style={{ '--bd-accent': state.accent, '--bd-accent-2': state.accent2, '--accent-color': state.accent, '--accent-texture': state.accentTexture ? `url("${state.accentTexture}")` : 'none' }}
    >
      {state.showBackground !== false && <div className="bd-backdrop" aria-hidden="true" />}

      <div className="bd-team-wrapper">
        <BreakdownHeader leftTeam={left.team} rightTeam={right.team} centerLogo={state.centerLogo} />

        <AccentBar />

        <div className="bd-team-mvprow">
          <MvpCard side="left" mvp={left.mvp} />
          <div className="bd-team-center-mvp">
            <div className="bd-team-mvp-label">KDA</div>
            <div className="bd-team-mvp-label">ACS</div>
            <div className="bd-team-mvp-label">FIRST KILLS</div>
          </div>
          <MvpCard side="right" mvp={right.mvp} />
        </div>

        <AccentBar />

        <div className="bd-team-bottomrow">
          <MapCard mapName={state.mapName} mapImage={state.mapImage} />

          <section className="bd-team-rows bd-team-rows-left">
            {[0, 1, 2, 3].map((row, i) => (
              <Fragment key={row}>
                {i > 0 && <div className="bd-team-thin-divider" aria-hidden="true" />}
                <PlayerRow side="left" player={left.rest[row]} />
              </Fragment>
            ))}
          </section>

          <div className="bd-team-center-bottom">
            {[0, 1, 2, 3].map((row, i) => (
              <Fragment key={row}>
                {i > 0 && <div className="bd-team-thin-divider" aria-hidden="true" />}
                <div className="bd-team-center-bottom-cell">
                  <div className="bd-team-center-bottom-label">KDA</div>
                  <div className="bd-team-center-bottom-label">ACS</div>
                </div>
              </Fragment>
            ))}
          </div>

          <section className="bd-team-rows bd-team-rows-right">
            {[0, 1, 2, 3].map((row, i) => (
              <Fragment key={row}>
                {i > 0 && <div className="bd-team-thin-divider" aria-hidden="true" />}
                <PlayerRow side="right" player={right.rest[row]} />
              </Fragment>
            ))}
          </section>

          <BrandingBox logo={state.brandingLogo} />
        </div>
      </div>
    </div>
  );
}
