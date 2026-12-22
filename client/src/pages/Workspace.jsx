export default function Workspace() {
  return (
    <div>
      <h2>Workspace</h2>
      <p className="muted">Open the Agent Select overlay or its control panel.</p>
      <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
        <a href="/control/agent-select" className="btn">Agent Select Control</a>
        <a href="/overlay/agent-select" target="_blank" rel="noreferrer" className="btn secondary">Open Overlay</a>
      </div>
    </div>
  );
}
