import { useEffect, useRef, useState } from 'react';

const OVERLAYS = [
  {
    key: 'agent-select',
    title: 'Agent Select',
    description: 'Live agent pick screen with team slots, timer, and hub.',
    overlayPath: '/overlay/agent-select',
    controlPath: '/control/agent-select',
    controlLabel: 'Agent Select Control',
  },
  {
    key: 'team-breakdown',
    title: 'Team Breakdown',
    description: 'Header scores, spotlight MVP, and 4v4 player stats table.',
    overlayPath: '/overlay/team-breakdown',
    controlPath: '/control/breakdown',
    controlLabel: 'Breakdown Panel',
  },
  {
    key: 'map-breakdown',
    title: 'Map Breakdown',
    description: 'Map stats comparison and round-by-round win timeline.',
    overlayPath: '/overlay/map-breakdown',
    controlPath: '/control/breakdown',
    controlLabel: 'Breakdown Panel',
  },
];

function OverlayPreview({ src, title }) {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(0.16);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width || 0;
      if (w > 0) setScale(w / 1920);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="hub-preview" ref={wrapRef}>
      <iframe
        className="hub-preview-frame"
        src={src}
        title={`${title} preview`}
        tabIndex={-1}
        scrolling="no"
        style={{ width: 1920, height: 1080, transform: `scale(${scale})` }}
      />
    </div>
  );
}

export default function Workspace() {
  const [copied, setCopied] = useState('');
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const copyLink = async (item) => {
    const url = `${origin}${item.overlayPath}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (err) { /* ignore */ }
      document.body.removeChild(ta);
    }
    setCopied(item.key);
    setTimeout(() => setCopied(''), 1500);
  };

  return (
    <div className="hub">
      <div className="hub-head">
        <div>
          <h2 className="hub-title">Overlays</h2>
          <p className="hub-subtitle">Copy an OBS browser source link or open its control panel.</p>
        </div>
      </div>

      <div className="hub-list">
        {OVERLAYS.map((item) => (
          <article className="hub-card" key={item.key}>
            <OverlayPreview src={item.overlayPath} title={item.title} />

            <div className="hub-info">
              <h3 className="hub-card-title">{item.title}</h3>
              <p className="hub-desc">{item.description}</p>
              <div className="hub-meta">
                <span className="hub-badge">1920 × 1080</span>
                <code className="hub-url">{origin}{item.overlayPath}</code>
              </div>
            </div>

            <div className="hub-actions">
              <button
                type="button"
                className={`hub-btn hub-btn-copy ${copied === item.key ? 'is-copied' : ''}`}
                onClick={() => copyLink(item)}
              >
                {copied === item.key ? 'Copied!' : 'Copy Link'}
              </button>
              <a className="hub-btn hub-btn-open" href={item.controlPath}>
                Open Link
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
