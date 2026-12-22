import { useSettings } from '../context/SettingsContext';

const TEAM = [
  { name: 'Player1', role: 'Duelist', kda: '1.4' },
  { name: 'Player2', role: 'Controller', kda: '1.1' },
  { name: 'Player3', role: 'Initiator', kda: '1.3' },
  { name: 'Player4', role: 'Sentinel', kda: '0.9' },
  { name: 'Player5', role: 'Flex', kda: '1.2' },
];

export default function OverlayTeamBreakdown() {
  const { settings } = useSettings();
  const cfg = settings?.overlays?.teamBreakdown || {};
  if (cfg.visible === false) return null;

  return (
    <div className="overlay-page">
      <div className="overlay-card">
        <h2>Team Breakdown</h2>
        <div className="grid" style={{ marginTop: 12 }}>
          {TEAM.map((p) => (
            <div key={p.name} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700 }}>{p.name}</div>
                <div className="muted" style={{ fontSize: 12 }}>{p.role}</div>
              </div>
              <span className="badge">KDA {p.kda}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
