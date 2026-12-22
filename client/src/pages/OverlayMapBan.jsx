import { useSettings } from '../context/SettingsContext';

const MAPS = [
  { name: 'Ascent', status: 'Ban' },
  { name: 'Bind', status: 'Pick' },
  { name: 'Haven', status: 'Ban' },
  { name: 'Split', status: 'Pick' },
  { name: 'Icebox', status: 'Decider' },
];

export default function OverlayMapBan() {
  const { settings } = useSettings();
  const cfg = settings?.overlays?.mapBan || {};
  const anim = cfg.animation !== false;

  if (cfg.visible === false) return null;

  return (
    <div className="overlay-page">
      <div className={'overlay-card ' + (anim ? 'anim-glow' : '')}>
        <h2>Map Ban</h2>
        <div className="grid grid-2" style={{ marginTop: 12 }}>
          {MAPS.map((m, i) => (
            <div key={m.name} className={'card ' + (anim ? 'anim-fade-in' : '')} style={{ animationDelay: `${i * 0.1}s`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700 }}>{m.name}</span>
              <span className="badge">{m.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
