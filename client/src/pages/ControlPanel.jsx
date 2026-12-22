import { useState, useEffect } from 'react';
import { useSettings } from '../context/SettingsContext';
import { AGENTS, SIDES } from '../data/agentSelectDefault';

const OVERLAYS = [
  { key: 'agentSelect', label: 'Agent Select', path: '/overlay/agent-select', animated: true },
  { key: 'mapBan', label: 'Map Ban', path: '/overlay/map-ban', animated: true },
  { key: 'mapBreakdown', label: 'Map Breakdown', path: '/overlay/map-breakdown', animated: false },
  { key: 'teamBreakdown', label: 'Team Breakdown', path: '/overlay/team-breakdown', animated: false },
];

function TeamEditor({ title, team, onChange }) {
  return (
    <div style={{ marginTop: 12, padding: 12, background: 'var(--panel-2)', borderRadius: 8 }}>
      <h3 style={{ marginBottom: 8 }}>{title}</h3>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <input value={team.name} onChange={(e) => onChange({ ...team, name: e.target.value })} placeholder="Team name" style={{ flex: 1, padding: 6, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--panel)', color: 'var(--text)' }} />
        <select value={team.side} onChange={(e) => onChange({ ...team, side: e.target.value })} style={{ padding: 6, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--panel)', color: 'var(--text)' }}>
          {SIDES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {team.players.map((p, i) => (
        <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
          <input value={p.name} onChange={(e) => {
            const players = team.players.map((pl, idx) => idx === i ? { ...pl, name: e.target.value } : pl);
            onChange({ ...team, players });
          }} placeholder="Player name" style={{ flex: 1, padding: 6, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--panel)', color: 'var(--text)' }} />
          <select value={p.agent} onChange={(e) => {
            const players = team.players.map((pl, idx) => idx === i ? { ...pl, agent: e.target.value } : pl);
            onChange({ ...team, players });
          }} style={{ flex: 1, padding: 6, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--panel)', color: 'var(--text)' }}>
            {AGENTS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
      ))}
    </div>
  );
}

export default function ControlPanel() {
  const { settings, setOverlay } = useSettings();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (settings?.overlays?.agentSelect) setForm(JSON.parse(JSON.stringify(settings.overlays.agentSelect)));
  }, [settings]);

  if (!settings) return <div>Loading...</div>;

  const saveAgentSelect = () => {
    if (form) setOverlay('agentSelect', form);
  };

  return (
    <div>
      <h2>Control Panel</h2>
      <p className="muted">Manage overlays. Animation toggle is available for Agent Select and Map Ban.</p>
      <div className="grid grid-2" style={{ marginTop: 16 }}>
        {OVERLAYS.map((o) => {
          const cfg = settings.overlays[o.key] || {};
          return (
            <div className="card" key={o.key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>{o.label}</h3>
                <a href={o.path} target="_blank" rel="noreferrer" className="btn secondary" style={{ fontSize: 12 }}>Open Overlay</a>
              </div>
              <div style={{ marginTop: 12, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <label className="toggle">
                  <span className="muted" style={{ fontSize: 13 }}>Visible</span>
                  <input type="checkbox" checked={!!cfg.visible} onChange={(e) => setOverlay(o.key, { visible: e.target.checked })} />
                  <span className="track"><span className="thumb" /></span>
                </label>
                {o.animated && (
                  <label className="toggle">
                    <span className="muted" style={{ fontSize: 13 }}>Animation</span>
                    <input type="checkbox" checked={!!cfg.animation} onChange={(e) => setOverlay(o.key, { animation: e.target.checked })} />
                    <span className="track"><span className="thumb" /></span>
                  </label>
                )}
                {o.key === 'agentSelect' && (
                  <button className="btn secondary" style={{ fontSize: 12 }} onClick={() => setEditing((v) => !v)}>
                    {editing ? 'Close Editor' : 'Edit Players'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editing && form && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>Agent Select Players</h3>
          <div style={{ marginBottom: 8 }}>
            <label className="muted" style={{ fontSize: 13 }}>Map name</label>
            <input value={form.mapName} onChange={(e) => setForm({ ...form, mapName: e.target.value })} style={{ width: '100%', padding: 6, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--panel)', color: 'var(--text)', marginTop: 4 }} />
          </div>
          <div className="grid grid-2">
            <TeamEditor title="Left Team" team={form.leftTeam} onChange={(t) => setForm({ ...form, leftTeam: t })} />
            <TeamEditor title="Right Team" team={form.rightTeam} onChange={(t) => setForm({ ...form, rightTeam: t })} />
          </div>
          <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
            <button className="btn" onClick={saveAgentSelect}>Save</button>
            <button className="btn secondary" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
