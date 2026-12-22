import { useSettings } from '../context/SettingsContext';

const MAPS = [
  { name: 'Ascent', attack: '52%', defense: '48%', win: '60%' },
  { name: 'Bind', attack: '49%', defense: '51%', win: '55%' },
  { name: 'Haven', attack: '54%', defense: '46%', win: '48%' },
];

export default function OverlayMapBreakdown() {
  const { settings } = useSettings();
  const cfg = settings?.overlays?.mapBreakdown || {};
  if (cfg.visible === false) return null;

  return (
    <div className="overlay-page">
      <div className="overlay-card">
        <h2>Map Breakdown</h2>
        <table style={{ width: '100%', marginTop: 12, borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ color: 'var(--muted)', fontSize: 13 }}>
              <th style={{ textAlign: 'left', padding: 6 }}>Map</th>
              <th style={{ padding: 6 }}>Attack</th>
              <th style={{ padding: 6 }}>Defense</th>
              <th style={{ padding: 6 }}>Win</th>
            </tr>
          </thead>
          <tbody>
            {MAPS.map((m) => (
              <tr key={m.name} style={{ borderTop: '1px solid var(--border)' }}>
                <td style={{ padding: 6, fontWeight: 700 }}>{m.name}</td>
                <td style={{ padding: 6, textAlign: 'center' }}>{m.attack}</td>
                <td style={{ padding: 6, textAlign: 'center' }}>{m.defense}</td>
                <td style={{ padding: 6, textAlign: 'center' }}>{m.win}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
